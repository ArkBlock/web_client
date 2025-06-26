<script>
  // @ts-nocheck
  /* eslint-disable */

  import ResultModal from "./ResultModal.svelte";
  import CodeView from "./CodeView.svelte";
  import { blocks } from "$lib/stores/test/ui/blocks.js";
  import { canvasView } from "$lib/stores/test/ui/canvasView.js";
  import Block from "./Block.svelte";
  import { connections } from "$lib/stores/test/ui/connections.js";
  import ConnectionLine from "./ConnectionLine.svelte";
  import { get } from "svelte/store";
  import { browser } from "$app/environment";
  import { selectedBlocks } from "$lib/stores/test/ui/selectedBlocks.js";
  import {
    TOTAL_LAYER_BLOCK_WIDTH,
    TOTAL_LAYER_BLOCK_HEIGHT,
    TOTAL_HANDLE_SIZE,
    HANDLE_OFFSET_FROM_EDGE
  } from "$lib/constants.js";
  import { goto } from "$app/navigation";
  import { HelpCircle, Trash2, Save, CodeXml, Plus, Minus, FileDown } from "@lucide/svelte";

  let isCodeView = false;
  let generatedCode = "";

  let showResultModal = false;
  let trainingResultData = null;

  const SNAP_DISTANCE = 40;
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

  let socket = null;
  let apiResponse = "학습하기 버튼을 눌러 시작하세요.";
  let isConnected = false;
  let runId = null;
  const WS_URL = "wss://api-dev.bit41.net/ws/train";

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
      fit: { epochs: 10, batch_size: 128 }
    };
  }

  async function startTraining() {
    if (!isConnected || !socket || socket.readyState === WebSocket.CLOSED) {
      apiResponse = "웹소켓 연결 시도 중...";
      try {
        await connectWebSocket();
      } catch (error) {
        apiResponse = `웹소켓 연결 실패: ${error.message}`;
        return;
      }
    }

    try {
      const blockData = generateTrainingJSON();
      if (!blockData) return;

      const initPacket = { id: "Init", code_lang: "keras", project: blockData };
      socket.send(JSON.stringify(initPacket));
      apiResponse = "블록 데이터 전송됨 - 학습 시작 요청 전송";
      console.log("전송된 블록 데이터:", JSON.stringify(blockData, null, 2));
    } catch (error) {
      apiResponse = `학습 시작/전송 오류: ${error.message}`;
      console.error("학습 시작/전송 오류:", error);
    }
  }

  function connectWebSocket() {
    return new Promise((resolve, reject) => {
      if (socket && socket.readyState === WebSocket.OPEN) {
        resolve();
        return;
      }

      socket = new WebSocket(WS_URL);

      const timer = setTimeout(() => {
        if (socket.readyState !== WebSocket.OPEN) {
          socket.close();
          reject(new Error("웹소켓 연결 시간 초과 (5초)."));
        }
      }, 5000);

      socket.onopen = () => {
        clearTimeout(timer);
        isConnected = true;
        apiResponse = "웹소켓 연결 성공.";
        resolve();
      };
      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          handleWebSocketMessage(data);
        } catch (e) {
          apiResponse = "메시지 파싱 오류";
        }
      };
      socket.onclose = (event) => {
        clearTimeout(timer);
        isConnected = false;
        runId = null;
        apiResponse = `웹소켓 연결 종료 (코드: ${event.code})`;
      };
      socket.onerror = (error) => {
        clearTimeout(timer);
        isConnected = false;
        reject(new Error("웹소켓 연결에 실패했습니다."));
      };
    });
  }

  function handleWebSocketMessage(data) {
    console.log("WebSocket 메시지 수신:", data);
    switch (data.id) {
      case "InitAck":
        runId = data.run_id;
        apiResponse = `✅ 학습 초기화 완료\nRun ID: ${runId}`;
        break;
      case "ProgressAck":
        const { epochs, total_epochs, batches, total_batches, loss, acc, val_loss, val_acc } = data;
        const currentEpoch = epochs;
        const currentBatch = batches?.[currentEpoch - 1] ?? "N/A";
        apiResponse = `📊 학습 진행 중...\n에포크: ${currentEpoch}/${total_epochs}\n배치: ${currentBatch}/${total_batches}\n손실: ${loss?.[currentEpoch - 1]?.toFixed(4) ?? "N/A"}\n정확도: ${acc?.[currentEpoch - 1]?.toFixed(4) ?? "N/A"}\n검증 손실: ${val_loss?.[currentEpoch - 1]?.toFixed(4) ?? "N/A"}\n검증 정확도: ${val_acc?.[currentEpoch - 1]?.toFixed(4) ?? "N/A"}`;
        break;
      case "EndAck":
        apiResponse = `🎉 학습 완료!`;
        trainingResultData = data;
        showResultModal = true;
        break;
      default:
        apiResponse = `❓ 알 수 없는 메시지: ${data.id}`;
    }
  }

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

<!-- [핵심 수정] {#if} 블록을 제거하고, 컴포넌트를 항상 DOM에 두도록 변경 -->
<ResultModal result={trainingResultData} bind:open={showResultModal} />

{#if isCodeView}
  <CodeView {generatedCode} on:close={() => (isCodeView = false)} />
{:else}
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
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
    <button class="toolbar-button" on:click={() => goto("/help")} title="도움말">
      <HelpCircle size={25} />
    </button>
    <button class="toolbar-button" on:click={clearAll} title="전체삭제">
      <Trash2 size={25} />
    </button>
    <button class="toolbar-button" on:click={saveCanvas} title="저장하기">
      <Save size={25} />
    </button>
    <button class="toolbar-button" on:click={loadCanvas} title="불러오기">
      <FileDown size={25} />
    </button>
    <button class="toolbar-button" on:click={showCode} title="코드보기">
      <CodeXml size={25} />
    </button>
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
