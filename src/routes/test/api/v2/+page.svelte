<script lang="ts">
  // 0626_[파일 및 코드 정리용] 기본 코드
  import { onMount } from "svelte";
  import ConnectionStatus from "./components/ConnectionStatus.svelte";
  import TrainingProgress from "./components/TrainingProgress.svelte";
  import BlockTemplate from "./components/BlockTemplate.svelte";
  import BlockList from "./components/BlockList.svelte";
  import { BlockService } from "./lib/services/blockService.js";
  import { WebSocketService } from "./lib/services/websocketService.js";
  import type { AppState, Block } from "./lib/types.js";

  // ============= 상태 변수들 =============
  let state: AppState = {
    blocks: [],
    connections: [],
    selectedBlock: null,
    blockCounter: 0,
    isConnected: false,
    socket: null,
    apiResponse: "",
    trainingStatus: "waiting",
    currentProgress: null,
    finalResults: null,
    runId: null
  };

  // 설정값
  let optimizer = "adam";
  let lossFunction = "sparse_categorical_crossentropy";
  let metrics = "accuracy";
  let showDetailedMetrics = false;

  // ============= Reactive Declarations =============
  $: isTrainingInProgress = state.trainingStatus === "training";
  $: canSendBlocks = state.isConnected && !isTrainingInProgress;
  $: hasBlocks = state.blocks.length > 0;
  // $: inputBlocks = state.blocks.filter((b) => b.type === "input");
  // $: layerBlocks = state.blocks.filter((b) => b.type !== "input");
  $: validationError = BlockService.validateBlocks(state.blocks);
  $: jsonPreview = hasBlocks ? getJSONPreview() : "블록을 추가해주세요";

  // ============= 이벤트 핸들러 함수들 =============
  function handleAddBlock(type: string) {
    BlockService.addBlock(state, type);
    state = state; // 반응성 트리거
  }

  function handleRemoveBlock(id: number) {
    BlockService.removeBlock(state, id);
    state = state; // 반응성 트리거
  }

  function handleSelectBlock(block: Block) {
    BlockService.selectBlock(state, block);
    state = state; // 반응성 트리거
  }

  function handleClearAllBlocks() {
    BlockService.clearAllBlocks(state);
    state = state; // 반응성 트리거
  }

  function handleConnectWebSocket() {
    WebSocketService.connect(state);
    state = state; // 반응성 트리거
  }

  function handleDisconnectWebSocket() {
    WebSocketService.disconnect(state);
    state = state; // 반응성 트리거
  }

  function handleSendBlocks() {
    try {
      const blockData = BlockService.generateBlockJSON(
        state.blocks,
        optimizer,
        lossFunction,
        metrics
      );
      WebSocketService.sendBlocks(state, blockData);
      state = state; // 반응성 트리거
    } catch (error) {
      state.apiResponse = `블록 전송 오류: ${error}`;
      state = state; // 반응성 트리거
    }
  }

  function handlePreviewJSON() {
    if (validationError) {
      state.apiResponse = `검증 오류: ${validationError}`;
    } else {
      state.apiResponse = "JSON 미리보기 완료";
    }
    state = state; // 반응성 트리거
  }

  function getJSONPreview(): string {
    try {
      const blockData = BlockService.generateBlockJSON(
        state.blocks,
        optimizer,
        lossFunction,
        metrics
      );
      return JSON.stringify(blockData, null, 2);
    } catch (error) {
      return `오류: ${error}`;
    }
  }

  // ============= 라이프사이클 =============
  onMount(() => {
    console.log("컴포넌트 초기화 완료");

    // 예제 블록 추가
    handleAddBlock("input");
    handleAddBlock("conv_2d");
    handleAddBlock("flatten");
    handleAddBlock("dense");
  });
</script>

<div class="container mx-auto max-w-7xl p-4">
  <h1 class="mb-6 text-3xl font-bold">🧠 딥러닝 블록 코딩 & 실시간 학습 모니터링</h1>

  <!-- 연결 상태 및 학습 상태 -->
  <ConnectionStatus
    isConnected={state.isConnected}
    runId={state.runId}
    trainingStatus={state.trainingStatus}
  />

  <!-- 실시간 학습 진행도 -->
  <TrainingProgress currentProgress={state.currentProgress} bind:showDetailedMetrics />

  <!-- 블록 템플릿 -->
  <BlockTemplate onAddBlock={handleAddBlock} onClearAllBlocks={handleClearAllBlocks} />

  <!-- 현재 블록 목록 -->
  <BlockList
    blocks={state.blocks}
    selectedBlock={state.selectedBlock}
    onSelectBlock={handleSelectBlock}
    onRemoveBlock={handleRemoveBlock}
  />

  <!-- 설정 -->
  <div class="mb-6 rounded-lg border p-4">
    <h2 class="mb-3 text-xl font-semibold">⚙️ 학습 설정</h2>
    <div class="grid grid-cols-2 gap-4 md:grid-cols-3">
      <div>
        <!-- svelte-ignore a11y_label_has_associated_control -->
        <label class="mb-1 block text-sm font-medium">옵티마이저</label>
        <select bind:value={optimizer} class="w-full rounded border p-2">
          <option value="adam">Adam</option>
          <option value="sgd">SGD</option>
          <option value="rmsprop">RMSprop</option>
        </select>
      </div>
      <div>
        <!-- svelte-ignore a11y_label_has_associated_control -->
        <label class="mb-1 block text-sm font-medium">손실 함수</label>
        <select bind:value={lossFunction} class="w-full rounded border p-2">
          <option value="sparse_categorical_crossentropy">Sparse Categorical Crossentropy</option>
          <option value="categorical_crossentropy">Categorical Crossentropy</option>
          <option value="mse">MSE</option>
        </select>
      </div>
    </div>
  </div>

  <!-- API 제어 버튼 -->
  <div class="mb-6">
    <h2 class="mb-3 text-xl font-semibold">🚀 WebSocket API 제어</h2>
    <div class="flex flex-wrap gap-3">
      <button
        class="rounded bg-blue-500 px-4 py-2 text-white transition-colors hover:bg-blue-600 disabled:opacity-50"
        on:click={handleConnectWebSocket}
        disabled={state.isConnected}
      >
        🔌 웹소켓 연결
      </button>

      <button
        class="rounded bg-red-500 px-4 py-2 text-white transition-colors hover:bg-red-600 disabled:opacity-50"
        on:click={handleDisconnectWebSocket}
        disabled={!state.isConnected}
      >
        🔌 웹소켓 해제
      </button>

      <button
        class="rounded bg-gray-500 px-4 py-2 text-white transition-colors hover:bg-gray-600"
        on:click={handlePreviewJSON}
      >
        📋 JSON 미리보기
      </button>

      <button
        class="rounded bg-green-500 px-4 py-2 text-white transition-colors hover:bg-green-600 disabled:opacity-50"
        on:click={handleSendBlocks}
        disabled={!canSendBlocks}
      >
        🚀 블록 전송 & 학습 시작
      </button>
    </div>
  </div>

  <!-- API 응답 표시 -->
  <div class="mb-6">
    <h2 class="mb-3 text-xl font-semibold">📡 API 응답</h2>
    <div class="rounded-lg border bg-gray-100 p-4">
      <pre class="text-sm whitespace-pre-wrap">{state.apiResponse || "응답 대기 중..."}</pre>
    </div>
  </div>

  <!-- 생성된 JSON 미리보기 -->
  <div class="mb-6">
    <h2 class="mb-3 text-xl font-semibold">📄 생성된 JSON 구조</h2>
    <div class="rounded-lg border bg-gray-100 p-4">
      <pre class="max-h-96 overflow-auto text-sm whitespace-pre-wrap">{jsonPreview}</pre>
    </div>
  </div>
</div>
