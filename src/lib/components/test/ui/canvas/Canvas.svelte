<script>
  // @ts-nocheck
  /* eslint-disable */
  import { onMount, onDestroy } from "svelte";
  import { browser } from "$app/environment";
  import { get } from "svelte/store";
  import ResultModal from "./ResultModal.svelte";
  import CodeView from "./CodeView.svelte";
  import Block from "./Block.svelte";
  import ConnectionLine from "./ConnectionLine.svelte";
  import HelpModal from "./HelpModal.svelte";
  import ErrorModal from "./ErrorModal.svelte";
  import { blocks } from "$lib/stores/test/ui/blocks.js";
  import { canvasView } from "$lib/stores/test/ui/canvasView.js";
  import { connections } from "$lib/stores/test/ui/connections.js";
  import { selectedBlocks } from "$lib/stores/test/ui/selectedBlocks.js";
  import EpochControlModal from "./EpochControlModal.svelte";
  import {
    AlertTriangle,
    HelpCircle,
    Trash2,
    Save,
    CodeXml,
    Plus,
    Minus,
    FileDown,
    X,
    RefreshCw,
    Copy,
    Download,
    Cog
  } from "@lucide/svelte";

  let blockIdCounter = 0;
  let connectionIdCounter = 0;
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
  let socket = null;
  let apiResponse = "학습하기 버튼을 눌러 시작하세요.";
  let isConnected = false;
  let runId = null;
  const WS_URL = "wss://api-dev.bit41.net/v1/ws/train";
  let showResultModal = false;
  let liveTrainingData = null;
  let showHelpModal = false;
  let errorMessages = [];
  let showErrorModal = false;
  let isEpochModalOpen = false;
  let trainingEpochs = 10; // 학습 에포크 기본값
  let trainingBatchSize = 128; // 배치 사이즈 기본값

  $: gridSize = 20 * $canvasView.zoom;
  $: gridPositionX = $canvasView.x % gridSize;
  $: gridPositionY = $canvasView.y % gridSize;

  // 스플리터(Splitter) 관련 변수들
  let splitterPosition = 60; // 좌측 패널 크기 (%)
  let isDraggingSplitter = false;
  let splitterStartX = 0;
  let splitterStartPosition = 0;
  let isLoadingCode = false;
  let codeErrors = [];
  let lastBlocksHash = "";
  // 코드보기 관련 상수
  const API_PYTHON_URL = "https://api-dev.bit41.net/v1/train";
  const CODE_PYTHON_URL = `${API_PYTHON_URL}/code`;
  const ERROR_PYTHON_URL = `${API_PYTHON_URL}/error`;

  /**
   * 블록 변경사항 감지 및 자동 코드 업데이트
   */
  $: if (isCodeView) {
    const currentHash = getBlocksHash();
    if (currentHash !== lastBlocksHash && lastBlocksHash !== "") {
      lastBlocksHash = currentHash;
      console.log("블록 구조 변경 감지 - 코드 업데이트 시작");
      debounceCodeUpdate();
    } else if (lastBlocksHash === "") {
      // 처음 코드뷰를 열 때
      lastBlocksHash = currentHash;
      generateCodeFromAPI();
    }
  }

  $: if (isCodeView && (trainingBatchSize || trainingConfig)) {
    debounceCodeUpdate();
  }

  // 학습 설정 변경 시에도 코드 업데이트
  $: if (isCodeView && (trainingEpochs || trainingBatchSize)) {
    debounceCodeUpdate();
  }
  // 블록 store 변경 감지를 위한 reactive statement
  $: if (isCodeView && $blocks) {
    debounceCodeUpdate();
  }
  // 연결 store 변경 감지를 위한 reactive statement
  $: if (isCodeView && $connections) {
    debounceCodeUpdate();
  }

  function toggleErrorModal() {
    showErrorModal = !showErrorModal;
  }
  function clearErrors() {
    errorMessages = [];
    showErrorModal = false;
  }
  function handleDragOver(e) {
    e.preventDefault();
  }

  function handleDrop(e) {
    e.preventDefault();
    const blockInfoStr = e.dataTransfer.getData("application/json");
    if (!blockInfoStr) return;
    try {
      const blockInfo = JSON.parse(blockInfoStr);
      if (blockInfo.category !== "layer") return;
      const rect = e.currentTarget.getBoundingClientRect();
      const scale = $canvasView.zoom;
      const x = (e.clientX - rect.left - $canvasView.x) / scale;
      const y = (e.clientY - rect.top - $canvasView.y) / scale;
      const newBlock = {
        id: blockIdCounter++,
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

  function generateTrainingJSON(showModal = true) {
    const allBlocks = get(blocks);
    const allConnections = get(connections);

    if (allBlocks.length === 0) {
      if (showModal) {
        errorMessages = ["캔버스에 블록이 없습니다."];
        showErrorModal = true;
        showResultModal = false;
      }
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

    if (startNodes.length !== 1 || startNodes[0].apiData.type !== "input_layer") {
      if (showModal) {
        errorMessages = [`모델의 시작점은 'Input_Layer'여야 하며, 하나만 있어야 합니다.`];
        showErrorModal = true;
        showResultModal = false;
      }
      return null;
    }

    const startNode = startNodes[0];
    const actualLayers = [];
    const queue = [startNode.id];
    const visitedBlockIds = new Set([startNode.id]);

    while (queue.length > 0) {
      const currentBlockId = queue.shift();
      const currentBlock = blockMap.get(currentBlockId);
      if (!currentBlock) continue;

      if (currentBlock.apiData.type !== "input_layer") {
        actualLayers.push(currentBlock);
      }

      const nextBlockIds = adjacencyList.get(currentBlockId) || [];
      for (const nextId of nextBlockIds) {
        if (!visitedBlockIds.has(nextId)) {
          visitedBlockIds.add(nextId);
          queue.push(nextId);
        }
      }
    }

    if (actualLayers.length === 0) {
      if (showModal) {
        errorMessages = [
          "모델은 Input Layer 외에 최소 하나 이상의 학습 레이어가 연결되어야 합니다."
        ];
        showErrorModal = true;
        showResultModal = false;
      }
      return null;
    }

    const processedLayers = [];
    let needsFlatten = false;

    for (const currentBlock of actualLayers) {
      if (!currentBlock.apiData) continue;

      const currentType = currentBlock.apiData.type;
      const optionsObject = {};

      if (currentBlock.apiData.options) {
        currentBlock.apiData.options.forEach((opt) => {
          const key = opt.key;
          let value = opt.value;
          if (value === null || value === undefined || value === "") return;

          if (key === "activation" && value === "none") {
            optionsObject[key] = null;
          } else if (["kernel_size", "strides", "pool_size"].includes(key)) {
            let parsedValue = [];
            if (typeof value === "number") parsedValue = [value];
            else if (typeof value === "string" && value.trim() !== "") {
              parsedValue = value
                .split(",")
                .map((s) => parseInt(s.trim(), 10))
                .filter((n) => !isNaN(n));
            }
            if (parsedValue.length > 0) optionsObject[key] = parsedValue;
          } else if (key === "use_bias" || key === "mask_zero" || key === "keepdims") {
            optionsObject[key] = value === "true" || value === true;
          } else {
            optionsObject[key] = value;
          }
        });
      }

      const isConvOrPool = [
        "conv_1d",
        "conv_2d",
        "conv_3d",
        "max_pooling_1d",
        "max_pooling_2d",
        "max_pooling_3d"
      ].includes(currentType);
      const isEmbedding = currentType === "embedding";

      if (currentType === "dense" && needsFlatten) {
        processedLayers.push({ id: -1, type: "flatten", options: {} });
        needsFlatten = false;
      }

      processedLayers.push({
        id: currentBlock.id,
        type: currentType,
        options: optionsObject
      });

      if (isConvOrPool || isEmbedding) {
        needsFlatten = true;
      }
      if (
        [
          "dense",
          "flatten",
          "identity",
          "activation",
          "masking",
          "einsum_dense",
          "global_max_pooling_1d",
          "global_max_pooling_2d",
          "global_max_pooling_3d",
          "global_average_pooling_1d",
          "global_average_pooling_2d",
          "global_average_pooling_3d"
        ].includes(currentType)
      ) {
        needsFlatten = false;
      }
    }

    return {
      version: 1,
      inputs: [{ id: 1 }],
      layers: processedLayers,
      compile: {
        optimizer: "adam",
        loss: "sparse_categorical_crossentropy",
        metrics: ["accuracy"]
      },
      fit: { epochs: 10, batch_size: 128 }
    };
  }

  async function startTraining() {
    errorMessages = [];
    showErrorModal = false;
    showResultModal = true;

    const blockData = generateTrainingJSON();
    if (!blockData) return;

    // [핵심 수정 1] blockData 객체에 에포크와 배치 사이즈 값을 설정합니다.
    // 이렇게 하면 서버로 전송되는 데이터에 사용자가 설정한 값이 포함됩니다.
    if (!blockData.fit) {
      blockData.fit = {};
    }
    blockData.fit.epochs = trainingEpochs;
    blockData.fit.batch_size = trainingBatchSize;

    liveTrainingData = {
      status: "connecting",
      message: "서버에 연결 중입니다...",
      epochs: [],
      loss: [],
      acc: [],
      val_loss: [],
      val_acc: [],
      epoch_time: [],
      total_time: null,
      isComplete: false,
      total_epochs: trainingEpochs
    };

    try {
      await connectWebSocket();
    } catch (error) {
      const msg = `웹소켓 연결 실패: ${error.message}.`;
      liveTrainingData = { ...liveTrainingData, status: "error", message: msg };
      apiResponse = msg;
      errorMessages = [...errorMessages, msg];
      showErrorModal = true;
      showResultModal = false;
      return;
    }
    if (socket && socket.readyState === WebSocket.OPEN) {
      try {
        const initPacket = { id: "Init", code_lang: "keras", project: blockData };
        socket.send(JSON.stringify(initPacket));
        apiResponse = "블록 데이터 전송됨 - 학습 시작 요청 전송";
      } catch (error) {
        const msg = `학습 시작/데이터 전송 오류: ${error.message}.`;
        liveTrainingData = { ...liveTrainingData, status: "error", message: msg };
        apiResponse = msg;
        errorMessages = [...errorMessages, msg];
        showErrorModal = true;
        showResultModal = false;
      }
    }
  }

  function connectWebSocket() {
    return new Promise((resolve, reject) => {
      if (!browser) return reject(new Error("WebSocket은 브라우저 환경에서만 사용 가능합니다."));
      if (socket && socket.readyState === WebSocket.OPEN) return resolve();
      if (socket) {
        socket.onclose = null;
        if (socket.readyState !== WebSocket.CLOSED) socket.close(1000, "새로운 연결 요청");
      }
      socket = new WebSocket(WS_URL);
      socket.onopen = () => {
        isConnected = true;
        apiResponse = "서버 연결 성공.";
        resolve();
      };
      socket.onmessage = (event) => {
        try {
          handleWebSocketMessage(JSON.parse(event.data));
        } catch (e) {
          const msg = "수신된 데이터 파싱 실패";
          if (liveTrainingData)
            liveTrainingData = { ...liveTrainingData, status: "error", message: msg };
          apiResponse = "메시지 파싱 오류";
          errorMessages = [...errorMessages, msg];
          showErrorModal = true;
          showResultModal = false;
          if (socket?.readyState === WebSocket.OPEN) socket.close(1001, "Invalid Data");
        }
      };
      socket.onclose = (event) => {
        isConnected = false;
        runId = null;
        apiResponse = `연결 종료. (코드: ${event.code})`;
        if (
          event.code !== 1000 &&
          liveTrainingData &&
          liveTrainingData.status !== "complete" &&
          liveTrainingData.status !== "error"
        ) {
          const msg = `서버 연결이 비정상적으로 끊어졌습니다.`;
          liveTrainingData = { ...liveTrainingData, status: "error", message: msg };
          errorMessages = [...errorMessages, msg];
          showErrorModal = true;
          showResultModal = false;
        }
      };
      socket.onerror = (err) => {
        console.error("WebSocket error:", err);
        apiResponse = "연결 오류 발생.";
        showResultModal = false;
        reject(err);
      };
    });
  }

  // epoch_total_durations를 epoch_time으로 변환
  function optimizeAndCleanData(rawData, prevEpochTime = []) {
    // epoch_total_durations가 undefined/null이면 이전 값 유지
    const epoch_total_durations = rawData.epoch_total_durations ?? prevEpochTime;
    const epochDataMap = new Map();
    const rawEpochs = Array.from({ length: (rawData.loss || []).length }, (_, i) => i + 1);
    rawEpochs.forEach((epoch, i) => {
      const loss = rawData.loss[i] !== -1 ? rawData.loss[i] : null;
      const acc = rawData.acc[i] !== -1 ? rawData.acc[i] : null;
      const val_loss = rawData.val_loss[i] !== -1 ? rawData.val_loss[i] : null;
      const val_acc = rawData.val_acc[i] !== -1 ? rawData.val_acc[i] : null;
      const epoch_time = epoch_total_durations ? epoch_total_durations[i] : null;
      epochDataMap.set(epoch, { loss, acc, val_loss, val_acc, epoch_time });
    });
    const epochs = Array.from(epochDataMap.keys()).sort((a, b) => a - b);
    const values = Array.from(epochDataMap.values());
    return {
      epochs,
      loss: values.map((v) => v.loss),
      acc: values.map((v) => v.acc),
      val_loss: values.map((v) => v.val_loss),
      val_acc: values.map((v) => v.val_acc),
      epoch_time: values.map((v) => v.epoch_time)
    };
  }

  function handleWebSocketMessage(data) {
    if (!liveTrainingData && data.id !== "RuntimeErrorAck" && data.id !== "BlockErrorAck") return;
    switch (data.id) {
      case "InitAck":
        runId = data.run_id;
        apiResponse = `✅ 학습 초기화 완료`;
        liveTrainingData = {
          ...liveTrainingData,
          status: "training",
          message: "학습이 시작되었습니다."
        };
        showResultModal = true;
        break;
      case "ProgressAck":
      case "EndAck": {
        const isComplete = data.id === "EndAck";
        // EndAck에서 epoch_total_durations가 없으면 기존 값 유지
        const cleanedData = optimizeAndCleanData(
          data,
          liveTrainingData && liveTrainingData.epoch_time ? liveTrainingData.epoch_time : []
        );
        liveTrainingData = {
          ...liveTrainingData,
          status: isComplete ? "complete" : "training",
          message: isComplete ? "학습이 성공적으로 완료되었습니다." : `학습 진행 중...`,
          isComplete,
          total_time: isComplete ? data.duration : null,
          ...cleanedData
        };
        apiResponse = isComplete ? "🎉 학습 완료!" : `📊 에포크 ${data.epoch} 완료.`;
        if (isComplete && socket?.readyState === WebSocket.OPEN)
          socket.close(1000, "Training completed");
        break;
      }
      case "RuntimeErrorAck":
        const msg = `서버 오류: ${data.message || "알 수 없는 오류"}`;
        apiResponse = `❌ 학습 오류 발생!`;
        if (liveTrainingData)
          liveTrainingData = { ...liveTrainingData, status: "error", message: msg };
        errorMessages = [...errorMessages, data.message];
        showErrorModal = true;
        showResultModal = false;
        break;
      case "BlockErrorAck": {
        if (data.errors && Array.isArray(data.errors)) {
          const formatted = data.errors.map((err) => {
            const errType = (err.type || "").toLowerCase();
            if ((errType === "dimensionerror" || errType === "dimension") && err.data) {
              return `블록 #${err.block_id} 입력/출력 차원 불일치: (출력 ${err.data.output_tensor}, 입력 ${err.data.input_tensor})`;
            }
            return `블록 #${err.block_id} 오류: ${err.message || err.type}`;
          });
          errorMessages = [...errorMessages, ...formatted];
          showErrorModal = true;
        } else {
          errorMessages = [...errorMessages, "블록 구성 오류가 감지되었습니다."];
          showErrorModal = true;
        }
        apiResponse = "❌ 블록 구성 오류 발생!";
        showResultModal = false;
        if (socket?.readyState === WebSocket.OPEN) socket.close(4000, "Block error");
        break;
      }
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
    }
  }
  onDestroy(() => {
    if (
      socket &&
      (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)
    ) {
      socket.onclose = null;
      socket.close(1000, "Component destroyed");
    }
  });

  /**
   * Python 코드보기 기능: getBlocksHash(), checkProjectErrors(), generateCodeFromAPI(), refreshCode()
   */
  // 블록 구성을 해시값으로 변환 -> 변경사항 감지
  function getBlocksHash() {
    const allBlocks = get(blocks);
    const allConnections = get(connections);

    const blockData = {
      blocks: allBlocks.map((b) => ({
        id: b.id,
        type: b.apiData?.type,
        options: b.apiData?.options ? JSON.parse(JSON.stringify(b.apiData.options)) : null,
        x: Math.round(b.x),
        y: Math.round(b.y),
        parameterChild: b.parameterChild,
        apiDataString: b.apiData ? JSON.stringify(b.apiData) : null
      })),
      connections: allConnections.map((c) => ({
        from: c.from,
        to: c.to,
        id: c.id
      })),
      // 학습 설정값도 포함하여 설정 변경 감지
      trainingConfig: {
        epochs: trainingEpochs,
        batchSize: trainingBatchSize
      }
    };
    return JSON.stringify(blockData);
  }

  // 디바운스 함수 - 너무 자주 업데이트되지 않도록 조절
  let updateCodeTimeout = null;
  function debounceCodeUpdate() {
    if (updateCodeTimeout) {
      clearTimeout(updateCodeTimeout);
    }

    updateCodeTimeout = setTimeout(() => {
      if (isCodeView && !isLoadingCode) {
        generateCodeFromAPI();
      }
    }, 300); // 300ms 지연
  }

  // Python API를 통한 에러 체크
  async function checkProjectErrors() {
    // 에러 모달 표시하지 않기 위해, false 추가
    const projectData = generateTrainingJSON(false);
    if (!projectData) return [];

    try {
      const response = await fetch(ERROR_PYTHON_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          code_lang: "keras",
          project: projectData
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      // + 디버깅을 위한 로그 추가
      console.log("API Response:", result);
      console.log("Errors array:", result.errors);

      const errors = result.errors || [];

      // + 각 오류의 타입 및 구조 확인
      if (errors.length > 0) {
        errors.forEach((error, index) => {
          console.log(`Error ${index}: `, error, typeof error);
        });
      }

      return errors;
    } catch (error) {
      console.error("Error checking project:", error);
      return [`에러 체크 실패: ${error.message}`];
    }
  }

  // Python API를 통한 코드 생성
  async function generateCodeFromAPI() {
    if (isLoadingCode) return;

    isLoadingCode = true;
    codeErrors = [];

    try {
      // 1. 먼저 에러 체크
      const errors = await checkProjectErrors();
      if (errors.length > 0) {
        const formattedErrors = errors.map((err) => {
          // err가 문자열인 경우, 그대로 반환
          if (typeof err === "string") {
            return err;
          }

          // err가 객체인 경우 API 응답 구조에 맞춰 처리
          if (typeof err === "object" && err !== null) {
            const errType = (err.type || "").toLowerCase();
            const blockId = err.block_id !== undefined ? err.block_id : "Unknown";

            if (errType === "dimensionerror" && err.data) {
              return `블록 #${blockId} 블럭아이디 오류: 출력 블럭 [${err.data.output_tensor}] => 입력 블럭 [${err.data.input_tensor}] 불일치`;
            }

            // message가 있는 경우 해당 메시지 사용 (개행 문자 제거)
            if (err.message) {
              return `블록 #${blockId} 오류: ${err.message.replace(/\n/g, " ").trim()}`;
            }

            // message가 없는 경우 type 사용
            if (err.type) {
              return `블록 #${blockId} 오류: ${err.type}`;
            }

            // 기타 경우 JSON으로 표시
            return `블록 #${blockId} 오류: ${JSON.stringify(err)}`;
          }

          // 기타 경우, 그냥 변환
          return String(err);
        });

        codeErrors = formattedErrors;
        generatedCode = `# 프로젝트에 오류가 있습니다:\n${formattedErrors.map((err) => `# - ${err}`).join("\n")}\n\n# 오류를 수정한 후 다시 시도해주세요.`;
        isLoadingCode = false;
        return;
      }

      // 2. 코드 생성 요청
      // 에러 모달 표시하지 않기 위해, false 추가
      const projectData = generateTrainingJSON(false);
      if (!projectData) {
        //generatedCode = "# 캔버스에 블록이 없습니다.";
        isLoadingCode = false;
        return;
      }

      // 사용자가 설정한 에포크와 배치 사이즈 반영.
      if (!projectData.fit) {
        projectData.fit = {};
      }
      projectData.fit.epochs = trainingEpochs;
      projectData.fit.batch_size = trainingBatchSize;

      const response = await fetch(CODE_PYTHON_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          code_lang: "keras",
          project: projectData
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      // + 디버깅을 위한 로그 추가
      console.log("Code Generation API Response:", result);
      console.log("Success:", result.success);
      console.log("Code:", result.code ? "Present" : "Missing");
      console.log("Message:", result.message);

      // result.success && 잠시삭제
      if (result.code) {
        generatedCode = result.code;
      } else if (result.success === false && result.message) {
        // 명시적으로 실패하고, 메시지가 있는 경우,
        throw new Error(result.message);
      } else {
        throw new Error(
          result.message || `코드 생성에 실패했습니다.\n API 응답: ${JSON.stringify(result)}`
        );
      }
    } catch (error) {
      console.error("Code generation failed:", error);
      generatedCode = `# 코드 생성 실패: ${error.message}`;
      codeErrors = [error.message];
    }

    isLoadingCode = false;
  }

  // Python 수동 코드 새로고침
  async function refreshCode() {
    lastBlocksHash = ""; // 해시 초기화로 강제 업데이트
    await generateCodeFromAPI();
  }
  /**
   * Python 코드보기 스플리터 함수: handleSplitterMouseDown(), handleSplitterMouseMove(),
   * handleSplitterMouseUp(), closeCodeView()
   */
  function handleSplitterMouseDown(e) {
    isDraggingSplitter = true;
    splitterStartX = e.clientX;
    splitterStartPosition = splitterPosition;

    document.addEventListener("mousemove", handleSplitterMouseMove);
    document.addEventListener("mouseup", handleSplitterMouseUp);
    document.body.style.cursor = "col-resize";
    e.preventDefault();
  }

  function handleSplitterMouseMove(e) {
    if (!isDraggingSplitter) return;

    const containerWidth = window.innerWidth;
    const deltaX = e.clientX - splitterStartX;
    const deltaPercent = (deltaX / containerWidth) * 100;

    let newPosition = splitterStartPosition + deltaPercent;
    newPosition = Math.max(20, Math.min(80, newPosition)); // 20%~80% 제한

    splitterPosition = newPosition;
  }

  function handleSplitterMouseUp() {
    isDraggingSplitter = false;
    document.removeEventListener("mousemove", handleSplitterMouseMove);
    document.removeEventListener("mouseup", handleSplitterMouseUp);
    document.body.style.cursor = "";
  }

  function closeCodeView() {
    isCodeView = false;
  }

  // 코드보기 복사 기능 함수
  async function copyCodeSplitter() {
    try {
      const textArea = document.createElement("textarea");
      textArea.value = generatedCode;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand("copy");
      document.body.removeChild(textArea);
      // 성공 피드백 -> 구현 한다면 여기 아래에 토스트로 구현.
      alert("코드가 클립보드에 복사되었습니다!");
    } catch (error) {
      console.error("복사 실패:", error);

      // fallback: 텍스트 선택 방식
      try {
        const testCopyCode = await navigator.clipboard.writeText(generatedCode);
        // 성공 피드백 -> 구현 한다면 여기 아래에 토스트로 구현.
        console.log(typeof testCopyCode);
      } catch (fallbackError) {
        console.error("Fallback 복사도 실패:", fallbackError);
        alert("복사에 실패했습니다.\n브라우저가 지원하지 않을 수 있습니다.");
      }
    }
  }

  // 코드보기 다운로드 기능 함수
  async function downloadCodeSplitter() {
    try {
      const dateTime = new Date();
      const timeStamp = dateTime.toISOString().slice(0, 19).replace(/[:-]/g, "").replace("T", "_");
      const fileName = `python_model_data_code_${timeStamp}`;

      const blob = new Blob([generatedCode], { type: "text/plain; charset=UTF-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;

      // 링크 클릭하여 다운로드 시작
      document.body.appendChild(link);
      link.click();

      // 정리
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error(`파일 다운로드 실패: ${error}`);
    }
  }

  // 이하 UI 상호작용 관련 함수들은 변경X
  function handleCanvasMouseDown(e) {
    const clickedBlockWrapper = e.target.closest(".block-wrapper");
    if (e.button === 0 && clickedBlockWrapper) {
      const blockId = parseInt(clickedBlockWrapper.dataset.blockId, 10);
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
  function handleWheel(e) {
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const prevZoom = $canvasView.zoom;
    let newZoom = prevZoom * (e.deltaY > 0 ? 0.9 : 1.1);
    newZoom = Math.max(0.2, Math.min(3, newZoom));

    const wx = (mouseX - $canvasView.x) / prevZoom;
    const wy = (mouseY - $canvasView.y) / prevZoom;
    const newX = mouseX - wx * newZoom;
    const newY = mouseY - wy * newZoom;

    canvasView.update((v) => ({
      ...v,
      zoom: newZoom,
      x: newX,
      y: newY
    }));
  }

  /**
   * 줌 인 ( zoom in )
   */
  function zoomIn() {
    const container = document.getElementById("canvas-container");
    if (!container) return;
    // 화면 중앙을 기준으로 줌
    const rect = container.getBoundingClientRect();
    const mouseX = rect.width / 2;
    const mouseY = rect.height / 2;

    const prevZoom = $canvasView.zoom;
    let newZoom = prevZoom * 1.1;
    newZoom = Math.max(0.1, Math.min(3, newZoom));
    const wx = (mouseX - $canvasView.x) / prevZoom;
    const wy = (mouseY - $canvasView.y) / prevZoom;
    const newX = mouseX - wx * newZoom;
    const newY = mouseY - wy * newZoom;
    canvasView.update((v) => ({
      ...v,
      zoom: newZoom,
      x: newX,
      y: newY
    }));
  }
  /**
   * 줌 아웃 ( zoom out )
   */
  function zoomOut() {
    const container = document.getElementById("canvas-container");
    if (!container) return;
    // 화면 중앙을 기준으로 줌
    const rect = container.getBoundingClientRect();
    const mouseX = rect.width / 2;
    const mouseY = rect.height / 2;

    const prevZoom = $canvasView.zoom;
    let newZoom = prevZoom * 0.9;
    newZoom = Math.max(0.1, Math.min(3, newZoom));
    const wx = (mouseX - $canvasView.x) / prevZoom;
    const wy = (mouseY - $canvasView.y) / prevZoom;
    const newX = mouseX - wx * newZoom;
    const newY = mouseY - wy * newZoom;
    canvasView.update((v) => ({
      ...v,
      zoom: newZoom,
      x: newX,
      y: newY
    }));
  }
  /**
   * 사용자 줌 설정 ( zoom setting )
   */
  function setZoom(targetZoom) {
    const container = document.getElementById("canvas-container");
    if (!container) return;

    // 줌 범위 제한
    const newZoom = Math.max(0.1, Math.min(3, targetZoom));

    // 화면 중앙을 기준으로 줌
    const rect = container.getBoundingClientRect();
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const prevZoom = $canvasView.zoom;
    const wx = (centerX - $canvasView.x) / prevZoom;
    const wy = (centerY - $canvasView.y) / prevZoom;
    const newX = centerX - wx * newZoom;
    const newY = centerY - wy * newZoom;
    canvasView.update((v) => ({
      ...v,
      zoom: newZoom,
      x: newX,
      y: newY
    }));
  }
  /**
   * 줌 리셋 ( 100% )
   */
  // function resetZoom() {
  //   setZoom(1.0);
  // }
  /**
   * 줌 입력 처리 ( zoom input handling )
   */
  function handleZoomInput(event) {
    const value = event.target.value;
    if (value.length > 3) {
      event.target.value = value.slice(0, 3);
    }
    parseFloat(event.target.value);
    if (!isNaN(value)) {
      // 퍼센트를 소수점으로 변환 (100% = 1.0)
      const zoomValue = value / 100;
      setZoom(zoomValue);
    }
  }
  /**
   * 키보드 입력 처리 (Enter 키)
   */
  function handleZoomKeydown(event) {
    if (event.key === "Enter") {
      handleZoomInput(event);
      event.target.blur(); // 포커스 해제
    }
  }
  /**
   * 슬라이더 값 변경 처리
   */
  function handleSliderChange(event) {
    const newZoom = parseFloat(event.target.value);
    setZoom(newZoom);
  }

  const SNAP_DISTANCE = 40;
  function handleStartConnection(e) {
    connecting = { fromBlockId: e.detail.fromBlockId, startPos: e.detail.startPos };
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
      const targetBlockElement = document.querySelector(
        `div[data-block-id='${block.id}'] .layer-block`
      );
      if (!targetBlockElement) continue;
      const targetWidth = targetBlockElement.offsetWidth;
      const handleX = block.x + targetWidth / 2;
      const handleY = block.y;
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
          { id: connectionIdCounter++, from: connecting.fromBlockId, to: toBlockId }
        ]);
      }
    }
    connecting = null;
    window.removeEventListener("mousemove", handleConnectionMove);
    window.removeEventListener("mouseup", handleConnectionEnd);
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
      const blockElement = document.querySelector(`div[data-block-id='${block.id}']`);
      if (!blockElement) continue;
      const blockWidth = blockElement.offsetWidth;
      const blockHeight = blockElement.querySelector(".layer-block").offsetHeight;
      const blockRight = block.x + blockWidth;
      const blockBottom = block.y + blockHeight;
      if (
        worldSelectionRect.x < blockRight &&
        worldSelectionRect.x + worldSelectionRect.width > block.x &&
        worldSelectionRect.y < blockBottom &&
        worldSelectionRect.y + worldSelectionRect.height > block.y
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
      connectionIdCounter = 0;
      errorMessages = [];
      showErrorModal = false;
    }
  }
  function saveCanvas() {
    alert("파일 저장함수 아직 미구현");
  }
  function loadCanvas() {
    alert("파일 불러오기 아직 미구현");
  }
  async function showCode() {
    isCodeView = true;
    // generatedCode = "사용자가 놓은 블록에 따라 Python 코드가 생성됩니다.";
    await generateCodeFromAPI();
  }
  function openEpochModal() {
    isEpochModalOpen = true;
  }
  function handleEpochSave(event) {
    trainingEpochs = event.detail.epochs;
    trainingBatchSize = event.detail.batchSize;
    isEpochModalOpen = false; // 저장 후 모달 닫기
  }
</script>

<!-- ///////////////////////////////////////////////////////////////////////// -->

<div class="canvas-wrapper">
  {#if showResultModal}
    <ResultModal open={true} bind:liveData={liveTrainingData} on:close={handleModalClose} />
  {/if}
  {#if showHelpModal}
    <HelpModal open={showHelpModal} on:close={() => (showHelpModal = false)} />
  {/if}
  {#if showErrorModal}
    <ErrorModal messages={errorMessages} on:close={clearErrors} />
  {/if}
  {#if isEpochModalOpen}
    <EpochControlModal
      epochs={trainingEpochs}
      batchSize={trainingBatchSize}
      on:save={handleEpochSave}
      on:close={() => (isEpochModalOpen = false)}
    />
  {/if}

  <!-- 항상 스플리터 컨테이너 사용 -->
  <div class="splitter-container">
    <!-- 좌측 패널 - 캔버스 (항상 존재) -->
    <div class="left-panel" style="width: {isCodeView ? splitterPosition : 100}%;">
      <div
        role="button"
        id="canvas-container"
        tabindex="0"
        class="canvas-container"
        on:dragover={handleDragOver}
        on:drop={handleDrop}
        on:wheel={handleWheel}
        on:mousedown={handleCanvasMouseDown}
        on:contextmenu|preventDefault
        style="
          background-size: {gridSize}px {gridSize}px;
          background-position: {gridPositionX}px {gridPositionY}px;
        "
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
              <ConnectionLine
                {conn}
                on:deleteConnection={(e) => {
                  connections.update((list) => list.filter((c) => c.id !== e.detail.id));
                }}
              />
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
              selected={$selectedBlocks.has(block.id)}
              on:startConnection={handleStartConnection}
            />
          {/each}
        </div>
      </div>

      <!-- 툴바들 -->
      <div class="toolbar-group toolbar-left">
        <button class="toolbar-button" on:click={() => (showHelpModal = true)} title="도움말"
          ><HelpCircle size={25} /></button
        >
        <button class="toolbar-button" on:click={clearAll} title="전체삭제"
          ><Trash2 size={25} /></button
        >
        <button class="toolbar-button" on:click={saveCanvas} title="저장하기"
          ><Save size={25} /></button
        >
        <button class="toolbar-button" on:click={loadCanvas} title="불러오기"
          ><FileDown size={25} /></button
        >
        <button
          class="toolbar-button"
          on:click={isCodeView ? closeCodeView : showCode}
          title={isCodeView ? "코드뷰 닫기" : "코드보기"}
        >
          {#if isCodeView}
            <X size={25} />
          {:else}
            <CodeXml size={25} />
          {/if}
        </button>
        <button class="toolbar-button" on:click={openEpochModal} title="학습 설정"
          ><Cog size={25} /></button
        >
      </div>
      <div class="toolbar-group toolbar-right">
        <button class="zoom-button" on:click={zoomOut}><Minus /></button>
        <input
          type="range"
          min="0.1"
          max="3"
          step="0.01"
          on:input={handleSliderChange}
          bind:value={$canvasView.zoom}
        />
        <button class="zoom-button" on:click={zoomIn}><Plus /></button>
        <span>
          <input
            class="zoom-input"
            type="number"
            min="10"
            max="300"
            value={Math.round($canvasView.zoom * 100)}
            on:input={handleZoomInput}
            on:keydown={handleZoomKeydown}
          />%</span
        >
      </div>
      <div class="websocket-status-box">
        <div class="status-indicator" class:connected={isConnected}></div>
        <span class="status-text">{apiResponse}</span>
      </div>
      <div class="bottom-right-controls">
        {#if errorMessages.length > 0}
          <div
            role="presentation"
            class="error-icon-wrapper"
            on:click={toggleErrorModal}
            title="오류 발생! 클릭하여 확인하세요."
          >
            <AlertTriangle color="white" size={24} />
            <span class="error-badge">{errorMessages.length}</span>
          </div>
        {/if}
        <button class="training-button" on:click={startTraining}> 학습하기 </button>
      </div>
    </div>

    <!-- 코드보기 모드일 때만 분할선과 오른쪽 패널 표시 -->
    {#if isCodeView}
      <!-- 분할선 -->
      <div role="presentation" class="splitter" on:mousedown={handleSplitterMouseDown}></div>

      <!-- 우측 패널 - 코드 뷰 -->
      <div class="right-panel" style="width: {100 - splitterPosition}%;">
        <div class="code-panel">
          <div class="code-header">
            <h3>Generated Python Code</h3>
            <div class="code-header-actions">
              {#if isLoadingCode}
                <div class="loading-indicator">
                  <RefreshCw size={16} class="spinning" />
                  <span>생성 중...</span>
                </div>
              {:else}
                <button
                  class="action-button"
                  on:click={copyCodeSplitter}
                  title="코드 복사"
                  disabled={!generatedCode ||
                    generatedCode.startsWith("# 코드 생성 실패") ||
                    generatedCode.startsWith("# 프로젝트에 오류가")}
                >
                  <Copy size={16} />
                </button>

                <button
                  class="action-button"
                  on:click={downloadCodeSplitter}
                  title="코드 다운로드"
                  disabled={!generatedCode ||
                    generatedCode.startsWith("# 코드 생성 실패") ||
                    generatedCode.startsWith("# 프로젝트에 오류가")}
                >
                  <Download size={16} />
                </button>

                <button
                  class="refresh-button"
                  on:click={refreshCode}
                  title="새로고침"
                  disabled={isLoadingCode}
                >
                  <RefreshCw size={16} />
                </button>
              {/if}
              <button class="close-button" on:click={closeCodeView} title="코드뷰 닫기">
                <X size={20} />
              </button>
            </div>
          </div>

          {#if codeErrors.length > 0}
            <div class="code-errors">
              <div class="error-header">
                <AlertTriangle size={16} />
                <span>코드 생성 오류</span>
              </div>
              <ul>
                {#each codeErrors as error}
                  <li>{error}</li>
                {/each}
              </ul>
            </div>
          {/if}

          <div class="code-content">
            <pre><code>{generatedCode}</code></pre>
          </div>
        </div>
      </div>
    {/if}
  </div>
</div>

<!-- ///////////////////////////////////////////////////////////////////////// -->

<style>
  .canvas-wrapper {
    position: relative;
    width: 100%;
    height: 100%;
  }
  .canvas-container {
    position: relative;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background-color: #f8f9fa;
    background-image: radial-gradient(#e0e0e0 1px, transparent 1px);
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
    left: 15px;
  }
  .toolbar-right {
    right: 15px;
  }
  .toolbar-button {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 45px;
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
  .zoom-input {
    width: 45px;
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
  .bottom-right-controls {
    position: absolute;
    bottom: 20px;
    right: 20px;
    z-index: 1000;
    display: flex;
    align-items: center;
    gap: 15px;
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
  .error-icon-wrapper {
    position: relative;
    width: 48px;
    height: 48px;
    background-color: #e74c3c;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    box-shadow: 0 4px 12px rgba(231, 76, 60, 0.4);
    transition: all 0.2s ease;
  }
  .error-icon-wrapper:hover {
    transform: translateY(-2px) scale(1.05);
    box-shadow: 0 6px 16px rgba(231, 76, 60, 0.5);
  }
  .error-badge {
    position: absolute;
    top: -2px;
    right: -2px;
    background-color: #c0392b;
    color: white;
    border-radius: 50%;
    width: 20px;
    height: 20px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 12px;
    font-weight: bold;
    border: 2px solid white;
  }

  /* 스플리터 관련 CSS 스타일 */
  .splitter-container {
    display: flex;
    width: 100%;
    height: 100%;
  }

  .left-panel {
    position: relative;
    height: 100%;
    min-width: 200px;
  }

  .right-panel {
    height: 100%;
    min-width: 200px;
    background-color: #f8f9fa;
  }

  .splitter {
    width: 4px;
    background-color: #ddd;
    cursor: col-resize;
    position: relative;
    transition: background-color 0.2s;
  }

  .splitter:hover {
    background-color: #2980b9;
  }

  .code-panel {
    height: 100%;
    display: flex;
    flex-direction: column;
    background-color: white;
    border-left: 1px solid #e0e0e0;
  }

  .code-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 15px 20px;
    background-color: #f8f9fa;
    border-bottom: 1px solid #e0e0e0;
  }

  .code-header h3 {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
    color: #333;
  }

  .code-header-actions {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .loading-indicator {
    display: flex;
    align-items: center;
    gap: 6px;
    color: #666;
    font-size: 14px;
  }

  .loading-indicator :global(.spinning) {
    animation: spin 1s linear infinite;
  }

  @keyframes spin {
    from {
      transform: rotate(0deg);
    }
    to {
      transform: rotate(360deg);
    }
  }

  .refresh-button {
    background: none;
    border: 1px solid #ddd;
    cursor: pointer;
    padding: 6px;
    border-radius: 4px;
    color: #666;
    transition: all 0.2s;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .refresh-button:hover:not(:disabled) {
    background-color: #e9ecef;
    color: #333;
    border-color: #adb5bd;
  }

  .refresh-button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .close-button {
    background: none;
    border: none;
    cursor: pointer;
    padding: 4px;
    border-radius: 4px;
    color: #666;
    transition: background-color 0.2s;
  }

  .close-button:hover {
    background-color: #e0e0e0;
    color: #333;
  }

  .code-errors {
    background-color: #f8d7da;
    border: 1px solid #f5c6cb;
    padding: 12px 16px;
    margin: 0;
  }

  .error-header {
    display: flex;
    align-items: center;
    gap: 8px;
    color: #721c24;
    font-weight: 600;
    margin-bottom: 8px;
  }

  .code-errors ul {
    margin: 0;
    padding-left: 20px;
    color: #721c24;
  }

  .code-errors li {
    margin-bottom: 4px;
  }

  .code-content {
    flex: 1;
    overflow: auto;
    padding: 20px;
  }

  .code-content pre {
    margin: 0;
    white-space: pre-wrap;
    word-wrap: break-word;
    font-family: "Monaco", "Menlo", "Ubuntu Mono", monospace;
    font-size: 14px;
    line-height: 1.5;
    background-color: #f8f9fa;
    padding: 20px;
    border-radius: 8px;
    border: 1px solid #e0e0e0;
  }

  .code-content code {
    color: #333;
  }

  /* 스플리터 복사, 다운로드 스타일 */
  .action-button {
    background: none;
    border: 1px solid #ddd;
    cursor: pointer;
    padding: 6px;
    border-radius: 4px;
    color: #666;
    transition: all 0.2s;
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 32px;
    height: 32px;
  }

  .action-button:hover:not(:disabled) {
    background-color: #e9ecef;
    color: #333;
    border-color: #adb5bd;
  }

  .action-button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    background-color: #f8f9fa;
  }

  /* 복사 버튼 hover 시 특별한 색상 */
  :global(.action-button:hover:not(:disabled):has(svg[data-lucide="copy"])) {
    background-color: #e7f3ff;
    border-color: #007acc;
    color: #007acc;
  }

  /* 다운로드 버튼 hover 시 특별한 색상 */
  :global(.action-button:hover:not(:disabled):has(svg[data-lucide="download"])) {
    background-color: #e8f5e8;
    border-color: #28a745;
    color: #28a745;
  }

  /* 기존 refresh-button 스타일을 action-button과 통일 */
  .refresh-button {
    background: none;
    border: 1px solid #ddd;
    cursor: pointer;
    padding: 6px;
    border-radius: 4px;
    color: #666;
    transition: all 0.2s;
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 32px;
    height: 32px;
  }

  .refresh-button:hover:not(:disabled) {
    background-color: #fff3cd;
    color: #856404;
    border-color: #ffc107;
  }

  .refresh-button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  /* 코드 헤더 액션 버튼들 간격 조정 */
  .code-header-actions {
    display: flex;
    align-items: center;
    gap: 8px; /* 간격을 8px로 조정 */
  }

  /* 반응형 디자인 - 작은 화면에서 버튼 크기 조정 */
  @media (max-width: 768px) {
    .action-button,
    .refresh-button {
      min-width: 28px;
      height: 28px;
      padding: 4px;
    }

    .code-header-actions {
      gap: 6px;
    }
  }
</style>
