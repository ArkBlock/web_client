<script>
  // @ts-nocheck
  /* eslint-disable */

  import { onMount, onDestroy } from "svelte";
  import { browser } from "$app/environment";

  import ResultModal from "./ResultModal.svelte";
  import CodeView from "./CodeView.svelte";
  import { blocks } from "$lib/stores/test/ui/blocks.js";
  import { canvasView } from "$lib/stores/test/ui/canvasView.js";
  import Block from "./Block.svelte";
  import { connections } from "$lib/stores/test/ui/connections.js";
  import ConnectionLine from "./ConnectionLine.svelte"; // ConnectionLine.svelte로 가정
  import { get } from "svelte/store";
  import { selectedBlocks } from "$lib/stores/test/ui/selectedBlocks.js";
  import {
    TOTAL_LAYER_BLOCK_WIDTH,
    TOTAL_LAYER_BLOCK_HEIGHT,
    TOTAL_HANDLE_SIZE,
    HANDLE_OFFSET_FROM_EDGE
  } from "$lib/constants.js";
  import { goto } from "$app/navigation";
  import { HelpCircle, Trash2, Save, CodeXml, Plus, Minus, FileDown } from "@lucide/svelte";

  // --- 상태 변수들 ---
  let isCodeView = false;
  let generatedCode = "";
  let connecting = null;
  let mousePos = { x: 0, y: 0 };
  let isPanning = false;
  let panStart = { x: 0, y: 0 };
  let viewStart = { x: 0, y: 0 };
  let isSelecting = false;
  let selectionStartPos = { x: 0, y: 0 };
  let selectionRect = { x: 0, y: 0, width: 0, height: 0 };
  let isMovingSelectedGroup = false;
  let selectedBlockMoveStartPos = { x: 0, y: 0 };
  let blockOriginalPositions = new Map();

  // --- 웹소켓 및 학습 결과 상태 변수 ---
  let socket = null;
  let apiResponse = "학습하기 버튼을 눌러 시작하세요.";
  let isConnected = false;
  let runId = null;
  const WS_URL = "wss://api-dev.bit41.net/ws/train";

  let showResultModal = false;
  let liveTrainingData = null;

  // [핵심 수정] 클라이언트 측 에포크 카운터
  let clientEpochCounter = 0;

  function handleDragOver(e) {
    e.preventDefault();
  }
  function handleDrop(e) {
    e.preventDefault();
    const blockInfoStr = e.dataTransfer.getData("application/json");
    if (!blockInfoStr) return;
    try {
      const blockInfo = JSON.parse(blockInfoStr);
      if (blockInfo.category !== "layer" && blockInfo.category !== "parameter") return;
      const rect = e.currentTarget.getBoundingClientRect();
      const scale = $canvasView.zoom;
      const x = (e.clientX - rect.left - $canvasView.x) / scale;
      const y = (e.clientY - rect.top - $canvasView.y) / scale;
      const newBlock = {
        id: Math.floor(Math.random() * 2147483647),
        ...blockInfo,
        x,
        y,
        apiData: blockInfo.apiDataTemplate
          ? JSON.parse(JSON.stringify(blockInfo.apiDataTemplate))
          : null,
        parameterChild: null
      };
      blocks.update((list) => [...list, newBlock]);
    } catch (err) {
      console.error("Failed to parse block info:", err);
    }
  }

  function generateTrainingJSON() {
    const allBlocks = get(blocks);
    const allConnections = get(connections);
    const finalLayers = [];
    const visitedBlockIds = new Set();
    if (allBlocks.length === 0) {
      apiResponse = "캔버스에 블록이 없습니다.";
      return null;
    }
    const blockMap = new Map(allBlocks.map((b) => [b.id, b]));
    const adjacencyList = new Map();
    allConnections.forEach((conn) => {
      if (!adjacencyList.has(conn.from)) adjacencyList.set(conn.from, []);
      adjacencyList.get(conn.from).push(conn.to);
    });
    const toNodeIds = new Set(allConnections.map((c) => c.to));
    const startNodes = allBlocks.filter((b) => b.category === "layer" && !toNodeIds.has(b.id));
    if (startNodes.length !== 1) {
      apiResponse = `모델의 시작점(Input)은 하나만 있어야 합니다. (현재 ${startNodes.length}개)`;
      return null;
    }
    const startNode = startNodes[0];
    const queue = [startNode.id];
    visitedBlockIds.add(startNode.id);
    while (queue.length > 0) {
      const currentBlockId = queue.shift();
      const currentBlock = blockMap.get(currentBlockId);
      if (!currentBlock) continue;
      if (currentBlock.category === "layer" && currentBlock.apiData) {
        finalLayers.push({
          id: currentBlock.id,
          type: currentBlock.apiData.type,
          options: currentBlock.apiData.options
        });
      }
      const nextBlockIds = adjacencyList.get(currentBlockId) || [];
      for (const nextId of nextBlockIds) {
        if (!visitedBlockIds.has(nextId)) {
          visitedBlockIds.add(nextId);
          queue.push(nextId);
        }
      }
    }
    if (finalLayers.length === 0) {
      apiResponse = "유효한 레이어 블록이 모델에 없습니다.";
      return null;
    }
    return {
      version: 1,
      inputs: [{ id: startNode.id }],
      layers: finalLayers,
      compile: {
        optimizer: "adam",
        loss: "sparse_categorical_crossentropy",
        metrics: ["accuracy"]
      },
      fit: { epochs: 2, batch_size: 128 } //에포크&배치 사이즈
    };
  }

  async function startTraining() {
    const blockData = generateTrainingJSON();
    if (!blockData) return;

    // [핵심 수정] 학습 시작 시 클라이언트 에포크 카운터 초기화
    clientEpochCounter = 0;

    showResultModal = true;
    liveTrainingData = {
      status: "connecting",
      message: "서버에 연결 중입니다...",
      epochs: [],
      loss: [],
      acc: [],
      val_loss: [],
      val_acc: [],
      total_time: null,
      isComplete: false,
      total_epochs: blockData.fit.epochs
    };

    if (!socket || socket.readyState !== WebSocket.OPEN) {
      try {
        await connectWebSocket();
      } catch (error) {
        console.error("WebSocket 연결 실패:", error);
        liveTrainingData = {
          ...liveTrainingData,
          status: "error",
          message: `웹소켓 연결 실패: ${error.message}. 모달을 닫아주세요.`
        };
        apiResponse = `웹소켓 연결 실패: ${error.message}`;
        return;
      }
    }

    if (socket && socket.readyState === WebSocket.OPEN) {
      try {
        const initPacket = { id: "Init", code_lang: "keras", project: blockData };
        socket.send(JSON.stringify(initPacket));
        apiResponse = "블록 데이터 전송됨 - 학습 시작 요청 전송";
      } catch (error) {
        console.error("데이터 전송 오류:", error);
        liveTrainingData = {
          ...liveTrainingData,
          status: "error",
          message: `학습 시작/데이터 전송 오류: ${error.message}. 모달을 닫아주세요.`
        };
        apiResponse = `학습 시작/데이터 전송 오류: ${error.message}`;
      }
    }
  }

  function connectWebSocket() {
    return new Promise((resolve, reject) => {
      if (!browser) {
        reject(new Error("WebSocket은 브라우저 환경에서만 사용 가능합니다."));
        return;
      }

      if (
        socket &&
        (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)
      ) {
        resolve();
        return;
      }

      socket = new WebSocket(WS_URL);

      socket.onopen = () => {
        isConnected = true;
        apiResponse = "서버 연결 성공.";
        resolve();
      };

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          handleWebSocketMessage(data);
        } catch (e) {
          console.error("메시지 파싱 오류:", e);
          liveTrainingData = {
            ...liveTrainingData,
            status: "error",
            message: "수신된 데이터 파싱에 실패했습니다. 모달을 닫아주세요."
          };
          apiResponse = "메시지 파싱 오류";
          if (socket && socket.readyState === WebSocket.OPEN) {
            socket.close(1001, "Protocol Error / Invalid Data"); // 서버가 잘못된 데이터 보내면 끊도록
          }
        }
      };

      socket.onclose = (event) => {
        isConnected = false;
        runId = null;
        apiResponse = `연결 종료. (코드: ${event.code}, 이유: ${event.reason || "없음"})`;
        console.log(`웹소켓 연결 종료. 코드: ${event.code}, 이유: ${event.reason || "없음"}`);

        if (event.code !== 1000 || event.reason !== "User closed modal") {
          if (liveTrainingData && liveTrainingData.status !== "complete") {
            liveTrainingData = {
              ...liveTrainingData,
              status: "error",
              message: `서버 연결이 끊어졌습니다. (${event.reason || "알 수 없는 이유"}). 모달을 닫아주세요.`
            };
          }
        }
        reject(new Error(`WebSocket 연결 종료: ${event.code}`));
      };

      socket.onerror = (err) => {
        console.error("WebSocket error:", err);
        apiResponse = "연결 오류 발생.";
        reject(err);
      };
    });
  }

  function handleWebSocketMessage(data) {
    if (!liveTrainingData) return;

    console.log("WebSocket 메시지 수신:", JSON.stringify(data, null, 2));

    switch (data.id) {
      case "InitAck":
        runId = data.run_id;
        apiResponse = `✅ 학습 초기화 완료\nRun ID: ${runId}`;
        liveTrainingData = {
          ...liveTrainingData,
          status: "training",
          message: "학습이 시작되었습니다."
        };
        break;
      case "ProgressAck":
        // [핵심 수정] 클라이언트 에포크 카운터 증가 및 실제 에포크 번호로 사용
        clientEpochCounter++;
        const currentClientEpoch = clientEpochCounter;

        // 서버에서 받은 loss/acc 배열의 첫 번째 값 사용 (또는 null 처리)
        // -1은 유효하지 않은 값이므로 null로 변환하여 그래프에 그리지 않도록 함
        const receivedLoss =
          data.loss && data.loss.length > 0 && data.loss[0] !== -1 ? data.loss[0] : null;
        const receivedAcc =
          data.acc && data.acc.length > 0 && data.acc[0] !== -1 ? data.acc[0] : null;

        liveTrainingData = {
          ...liveTrainingData,
          status: "training",
          message: `학습 진행 중... (에포크 ${currentClientEpoch}/${liveTrainingData.total_epochs})`,

          // 기존 epochs, loss, acc 배열에 현재 에포크 번호와 데이터 추가 (불변성 유지)
          epochs: [...(liveTrainingData.epochs || []), currentClientEpoch],
          loss: [...(liveTrainingData.loss || []), receivedLoss],
          acc: [...(liveTrainingData.acc || []), receivedAcc],

          // val_loss와 val_acc는 서버에서 이미 누적된 배열로 온다고 가정하고 직접 할당
          val_loss: data.val_loss || [],
          val_acc: data.val_acc || []
        };
        apiResponse = `📊 학습 진행 중... 에포크: ${currentClientEpoch}/${liveTrainingData.total_epochs}`;
        break;
      case "EndAck":
        apiResponse = `🎉 학습 완료!`;
        liveTrainingData = {
          ...liveTrainingData,
          status: "complete",
          message: "학습이 성공적으로 완료되었습니다.",
          isComplete: true,
          total_time: data.total_time
        };
        // [핵심 수정] 학습 완료 시 웹소켓 연결 종료
        if (socket && socket.readyState === WebSocket.OPEN) {
          socket.close(1000, "Training completed");
          console.log("학습 완료. 웹소켓 연결 종료.");
        }
        break;
      default:
        apiResponse = `❓ 알 수 없는 메시지: ${data.id}`;
    }
  }

  function handleModalClose() {
    showResultModal = false;
    liveTrainingData = null;

    if (
      socket &&
      (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)
    ) {
      socket.close(1000, "User closed modal");
      apiResponse = "사용자가 연결을 종료했습니다.";
      console.log("웹소켓 연결이 사용자에 의해 종료되었습니다.");
    }
  }

  onDestroy(() => {
    if (
      socket &&
      (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)
    ) {
      socket.onclose = null;
      socket.close(1000, "Component destroyed");
      console.log("Canvas component destroyed. WebSocket closed.");
    }
  });

  // --- 이하 기존 Canvas 관련 함수들 (수정 없음) ---
  const SNAP_DISTANCE = 40;
  function handleCanvasMouseDown(e) {
    const clickedBlockWrapper = e.target.closest(".block-wrapper");
    if (e.button === 0 && clickedBlockWrapper) {
      const blockId = parseInt(clickedBlockWrapper.dataset.blockId, 10);
      if (isNaN(blockId)) return;
      if ($selectedBlocks.has(blockId)) {
        isMovingSelectedGroup = true;
        const rect = e.currentTarget.getBoundingClientRect();
        const scale = $canvasView.zoom;
        selectedBlockMoveStartPos = {
          x: (e.clientX - rect.left - $canvasView.x) / scale,
          y: (e.clientY - rect.top - $canvasView.y) / scale
        };
        blockOriginalPositions.clear();
        for (const id of $selectedBlocks) {
          const block = get(blocks).find((b) => b.id === id);
          if (block) blockOriginalPositions.set(id, { x: block.x, y: block.y });
        }
        window.addEventListener("mousemove", handleMoveSelectedBlocks);
        window.addEventListener("mouseup", handleMoveSelectedBlocksEnd);
        return;
      }
    }
    if (e.button === 2 && !clickedBlockWrapper) {
      isSelecting = true;
      selectedBlocks.set(new Set());
      const rect = e.currentTarget.getBoundingClientRect();
      selectionStartPos = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      selectionRect = { x: selectionStartPos.x, y: selectionStartPos.y, width: 0, height: 0 };
      window.addEventListener("mousemove", handleSelectionMove);
      window.addEventListener("mouseup", handleSelectionEnd);
      return;
    }
    if (e.button === 0 && !clickedBlockWrapper) {
      isPanning = true;
      panStart = { x: e.clientX, y: e.clientY };
      viewStart = { x: $canvasView.x, y: $canvasView.y };
      window.addEventListener("mousemove", handleCanvasMouseMove);
      window.addEventListener("mouseup", handleCanvasMouseUp);
      selectedBlocks.set(new Set());
    }
  }
  function handleMoveSelectedBlocks(e) {
    if (!isMovingSelectedGroup) return;
    const rect = document.getElementById("canvas-container").getBoundingClientRect();
    const scale = $canvasView.zoom;
    const currentMouseX = (e.clientX - rect.left - $canvasView.x) / scale;
    const currentMouseY = (e.clientY - rect.top - $canvasView.y) / scale;
    const dx = currentMouseX - selectedBlockMoveStartPos.x;
    const dy = currentMouseY - selectedBlockMoveStartPos.y;
    blocks.update((currentBlocks) =>
      currentBlocks.map((block) => {
        if ($selectedBlocks.has(block.id)) {
          const originalPos = blockOriginalPositions.get(block.id);
          if (originalPos) return { ...block, x: originalPos.x + dx, y: originalPos.y + dy };
        }
        return block;
      })
    );
  }
  function handleMoveSelectedBlocksEnd() {
    isMovingSelectedGroup = false;
    window.removeEventListener("mousemove", handleMoveSelectedBlocks);
    window.removeEventListener("mouseup", handleMoveSelectedBlocksEnd);
    blockOriginalPositions.clear();
  }
  function zoomIn() {
    canvasView.update((v) => ({ ...v, zoom: Math.min(3, v.zoom + 0.1) }));
  }
  function zoomOut() {
    canvasView.update((v) => ({ ...v, zoom: Math.max(0.2, v.zoom - 0.1) }));
  }
  function handleStartConnection(e) {
    connecting = {
      fromBlockId: e.detail.fromBlockId,
      startPos: { x: e.detail.startPos.x, y: e.detail.startPos.y }
    };
    window.addEventListener("mousemove", handleConnectionMove);
    window.addEventListener("mouseup", handleConnectionEnd);
  }
  function handleConnectionMove(e) {
    if (!connecting) return;
    const rect = document.getElementById("canvas-container").getBoundingClientRect();
    const scale = $canvasView.zoom;
    mousePos = {
      x: (e.clientX - rect.left - $canvasView.x) / scale,
      y: (e.clientY - rect.top - $canvasView.y) / scale
    };
  }
  function handleConnectionEnd(e) {
    if (!connecting) return;
    const rect = document.getElementById("canvas-container").getBoundingClientRect();
    const scale = $canvasView.zoom;
    const mouseUpPos = {
      x: (e.clientX - rect.left - $canvasView.x) / scale,
      y: (e.clientY - rect.top - $canvasView.y) / scale
    };
    let bestTarget = null;
    let minDistance = SNAP_DISTANCE / scale;
    for (const block of get(blocks)) {
      if (block.id === connecting.fromBlockId) continue;
      const handleX = block.x + TOTAL_LAYER_BLOCK_WIDTH / 2;
      const handleY = block.y + HANDLE_OFFSET_FROM_EDGE + TOTAL_HANDLE_SIZE / 2;
      const distance = Math.sqrt(
        Math.pow(mouseUpPos.x - handleX, 2) + Math.pow(mouseUpPos.y - handleY, 2)
      );
      if (distance < minDistance) {
        minDistance = distance;
        bestTarget = block;
      }
    }
    if (bestTarget) {
      const toBlockId = bestTarget.id;
      const exists = get(connections).some(
        (c) => c.from === connecting.fromBlockId && c.to === toBlockId
      );
      if (!exists) {
        connections.update((list) => [
          ...list,
          {
            id: Math.floor(Math.random() * 2147483647),
            from: connecting.fromBlockId,
            to: toBlockId
          }
        ]);
      }
    }
    connecting = null;
    window.removeEventListener("mousemove", handleConnectionMove);
    window.removeEventListener("mouseup", handleConnectionEnd);
  }
  function handleWheel(e) {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    canvasView.update((v) => {
      let newZoom = v.zoom + delta * v.zoom;
      newZoom = Math.max(0.2, Math.min(3, newZoom));
      return { ...v, zoom: newZoom };
    });
  }
  function handleCanvasMouseMove(e) {
    if (!isPanning) return;
    const dx = e.clientX - panStart.x;
    const dy = e.clientY - panStart.y;
    canvasView.update((v) => ({ ...v, x: viewStart.x + dx, y: viewStart.y + dy }));
  }
  function handleCanvasMouseUp() {
    isPanning = false;
    window.removeEventListener("mousemove", handleCanvasMouseMove);
    window.removeEventListener("mouseup", handleCanvasMouseUp);
  }
  function handleSelectionMove(e) {
    if (!isSelecting) return;
    const rect = document.getElementById("canvas-container").getBoundingClientRect();
    const currentPos = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    const newX = Math.min(selectionStartPos.x, currentPos.x);
    const newY = Math.min(selectionStartPos.y, currentPos.y);
    const newWidth = Math.abs(selectionStartPos.x - currentPos.x);
    const newHeight = Math.abs(selectionStartPos.y - currentPos.y);
    selectionRect = { x: newX, y: newY, width: newWidth, height: newHeight };
    updateSelection();
  }
  function handleSelectionEnd() {
    isSelecting = false;
    selectionRect = { x: 0, y: 0, width: 0, height: 0 };
    window.removeEventListener("mousemove", handleSelectionMove);
    window.removeEventListener("mouseup", handleSelectionEnd);
  }
  function updateSelection() {
    const scale = $canvasView.zoom;
    const viewX = $canvasView.x;
    const viewY = $canvasView.y;
    const worldSelectionRect = {
      x: (selectionRect.x - viewX) / scale,
      y: (selectionRect.y - viewY) / scale,
      width: selectionRect.width / scale,
      height: selectionRect.height / scale
    };
    const newSelectedIds = new Set();
    const allBlocks = get(blocks);
    for (const block of allBlocks) {
      const blockRight = block.x + TOTAL_LAYER_BLOCK_WIDTH;
      const blockBottom = block.y + TOTAL_LAYER_BLOCK_HEIGHT;
      const selectionRight = worldSelectionRect.x + worldSelectionRect.width;
      const selectionBottom = worldSelectionRect.y + worldSelectionRect.height;
      if (
        worldSelectionRect.x < blockRight &&
        selectionRight > block.x &&
        worldSelectionRect.y < blockBottom &&
        selectionBottom > block.y
      ) {
        newSelectedIds.add(block.id);
      }
    }
    selectedBlocks.set(newSelectedIds);
  }
  function clearAll() {
    if (browser && confirm("모든 블록과 연결을 삭제하시겠습니까?")) {
      blocks.set([]);
      connections.set([]);
      selectedBlocks.set(new Set());
    }
  }
  function saveCanvas() {
    alert("파일 저장함수 아직 미구현");
  }
  function loadCanvas() {
    alert("파일 불러오기 아직 미구현");
  }
  function showCode() {
    generatedCode = "Python 코드 생성 로직이 필요합니다.";
    isCodeView = true;
  }
</script>

{#if showResultModal}
  <!-- [핵심 수정] open={true}로 강제하여 모달이 닫히지 않도록 함 -->
  <!-- on:close 이벤트는 여전히 handleModalClose를 호출 -->
  <ResultModal open={true} bind:liveData={liveTrainingData} on:close={handleModalClose} />
{/if}

{#if isCodeView}
  <CodeView {generatedCode} on:close={() => (isCodeView = false)} />
{:else}
  <div
    id="canvas-container"
    tabindex="0"
    class="canvas-container"
    on:dragover={handleDragOver}
    on:drop={handleDrop}
    on:wheel={handleWheel}
    on:mousedown={handleCanvasMouseDown}
    on:contextmenu|preventDefault
  >
    {#if isSelecting}
      <div
        class="selection-box"
        style="left:{selectionRect.x}px; top:{selectionRect.y}px; width:{selectionRect.width}px; height:{selectionRect.height}px;"
      ></div>
    {/if}
    <div
      id="canvas-content"
      class="canvas-content"
      style="transform: translate({$canvasView.x}px, {$canvasView.y}px) scale({$canvasView.zoom});"
    >
      <svg class="connection-svg">
        {#each $connections as conn (conn.id)}
          <ConnectionLine {conn} />
        {/each}
        {#if connecting}
          <line
            x1={connecting.startPos.x}
            y1={connecting.startPos.y}
            x2={mousePos.x}
            y2={mousePos.y}
            class="connecting-line-preview"
          />
        {/if}
      </svg>
      {#each $blocks as block (block.id)}
        <Block
          {block}
          selected={typeof $selectedBlocks.has === "function" && $selectedBlocks.has(block.id)}
          on:startConnection={handleStartConnection}
        />
      {/each}
    </div>
  </div>
  <div class="toolbar-group toolbar-left">
    <button class="toolbar-button" on:click={() => goto("/help")} title="도움말"
      ><HelpCircle size={25} /></button
    >
    <button class="toolbar-button" on:click={clearAll} title="전체삭제"><Trash2 size={25} /></button
    >
    <button class="toolbar-button" on:click={saveCanvas} title="저장하기"><Save size={25} /></button
    >
    <button class="toolbar-button" on:click={loadCanvas} title="불러오기"
      ><FileDown size={25} /></button
    >
    <button class="toolbar-button" on:click={showCode} title="코드보기"
      ><CodeXml size={25} /></button
    >
  </div>
  <div class="toolbar-group toolbar-right">
    <button class="zoom-button" on:click={zoomOut}><Minus /></button>
    <input type="range" min="0.2" max="3" step="0.01" bind:value={$canvasView.zoom} />
    <button class="zoom-button" on:click={zoomIn}><Plus /></button>
    <span>{Math.round($canvasView.zoom * 100)}%</span>
  </div>
  <div class="websocket-status-box">
    <div class="status-indicator" class:connected={isConnected}></div>
    <span class="status-text">{apiResponse}</span>
  </div>
  <div
    style="position: absolute; bottom: 20px; right: 20px; z-index: 1000; display: flex; gap: 10px;"
  >
    <button class="training-button" on:click={startTraining}> 학습하기 </button>
  </div>
{/if}

<style>
  .canvas-container {
    position: relative;
    width: 100%;
    height: 100vh;
    background: #ecf0f1;
    overflow: hidden;
  }
  .canvas-container:focus {
    outline: none;
  }
  .canvas-content {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    height: 100%;
    transform-origin: top left;
  }
  .selection-box {
    position: absolute;
    border: 1px solid #2980b9;
    background-color: rgba(41, 128, 185, 0.2);
    z-index: 999;
    pointer-events: none;
  }
  .connection-svg {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    overflow: visible;
  }
  .connecting-line-preview {
    stroke: #aaa;
    stroke-width: 2;
    stroke-dasharray: 5, 5;
  }
  .toolbar-group {
    position: absolute;
    top: 10px;
    z-index: 1000;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 12px;
    background-color: rgba(255, 255, 255, 0.8);
    border-radius: 8px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    backdrop-filter: blur(5px);
  }
  .toolbar-left {
    left: 10px;
  }
  .toolbar-right {
    right: 10px;
  }
  .toolbar-button {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    padding: 0;
    border: 1px solid #bdc3c7;
    border-radius: 6px;
    background-color: #fff;
    cursor: pointer;
    transition: background-color 0.2s;
    color: #34495e;
  }
  .toolbar-button:hover {
    background-color: #f0f0f0;
  }
  .zoom-button {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    border: 1px solid #bdc3c7;
    background-color: #fff;
    font-size: 16px;
    font-weight: bold;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
  }
  .zoom-button:hover {
    background-color: #f0f0f0;
  }
  .training-button {
    padding: 12px 24px;
    border: none;
    border-radius: 8px;
    color: white;
    font-size: 20px;
    font-weight: bold;
    cursor: pointer;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    transition: all 0.2s ease;
    background: linear-gradient(45deg, #1285d1, #2980b9);
  }
  .training-button:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 16px rgba(0, 0, 0, 0.2);
    background: linear-gradient(45deg, #4ea8e1, #3498db);
  }
  .websocket-status-box {
    position: absolute;
    bottom: 20px;
    left: 10px;
    z-index: 1000;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    background-color: rgba(255, 255, 255, 0.8);
    border-radius: 8px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    backdrop-filter: blur(5px);
    font-size: 14px;
    color: #333;
  }
  .status-indicator {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background-color: #e74c3c;
    transition: background-color 0.3s;
  }
  .status-indicator.connected {
    background-color: #2ecc71;
  }
  .status-text {
    flex-grow: 1;
    white-space: pre-wrap;
    max-width: 300px;
    line-height: 1.4;
  }
</style>
