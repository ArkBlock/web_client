<!-- +page.svelte - 시각화 모달이 포함된 학습 시스템 
시각화 모달이 포함2 
-->
<script lang="ts">
  import { onMount } from "svelte";

  /* eslint-disable */

  // ============= 타입 정의 =============
  interface Block {
    id: number;
    type: string;
    x: number;
    y: number;
    options: Record<string, any>;
  }

  interface Connection {
    from: number;
    to: number;
  }

  // ProgressAck 패킷 구조 타입 (서버로부터 수신)
  interface ProgressData {
    epochs: number; // 현재 학습 중인 에포크 번호 (1부터 시작)
    total_epochs: number; // 총 에포크 수
    batches: number[]; // 각 에포크별 완료된 배치 수 배열 (미진행시 null)
    total_batches: number; // 각 에포크당 총 배치 수
    epoch_total_durations: number[]; // 각 에포크별 총 소요시간(ms) 배열 (미진행시 null)
    batch_per_mean_durations: number[]; // 각 에포크별 배치당 평균 소요시간(ms) 배열 (미진행시 null)
    loss: number[]; // 각 에포크별 훈련 손실 배열 (미진행시 null)
    acc: number[]; // 각 에포크별 훈련 정확도 배열 (미진행시 null)
    val_loss: number[]; // 각 에포크별 검증 손실 배열 (미진행시 null)
    val_acc: number[]; // 각 에포크별 검증 정확도 배열 (미진행시 null)
  }

  // 현재 에포크 정보 헬퍼 타입
  interface CurrentEpochInfo {
    epochNumber: number;
    completedBatches: number;
    totalBatches: number;
    loss: number | null;
    acc: number | null;
    val_loss: number | null;
    val_acc: number | null;
    epochDuration: number | null;
    batchMeanDuration: number | null;
  }

  // ============= 상태 변수 =============
  let blocks: Block[] = [];
  let connections: Connection[] = [];
  let selectedBlock: Block | null = null;
  let blockCounter = 0;

  // 모달 및 학습 관련 상태
  let showModal = false;
  let isTraining = false;
  let modalContent = "";
  let socket: WebSocket | null = null;
  let runId: string | null = null;

  // 시각화를 위한 추가 상태
  let currentPhase = "connecting"; // connecting, training, completed, error
  let progressData: ProgressData | null = null;
  let trainingHistory: any[] = [];

  // 설정값
  let optimizer = "adam";
  let lossFunction = "sparse_categorical_crossentropy";
  let metrics = "accuracy";
  let epochs = 10;
  let batchSize = 128;

  // WebSocket API 엔드포인트
  const WS_URL = "wss://api-dev.bit41.net/ws/train";

  // ============= 블록 템플릿 =============
  const blockTemplates: Record<
    string,
    {
      title: string;
      options: Record<
        string,
        {
          type: string;
          default: any;
          label: string;
          options?: string[];
          step?: number;
          min?: number;
          max?: number;
        }
      >;
    }
  > = {
    input: {
      title: "📥 입력",
      options: {
        dataset_id: { type: "number", default: 1, label: "데이터셋 ID" }
      }
    },
    conv_2d: {
      title: "🔍 Conv2D",
      options: {
        filters: { type: "number", default: 32, label: "필터 수" },
        kernel_size: { type: "text", default: "3,3", label: "커널 크기" },
        activation: {
          type: "select",
          default: "relu",
          options: ["relu", "sigmoid", "tanh", "none"],
          label: "활성화 함수"
        }
      }
    },
    max_pooling_2d: {
      title: "📉 MaxPool2D",
      options: {
        pool_size: { type: "text", default: "2,2", label: "풀 크기" }
      }
    },
    flatten: {
      title: "📏 Flatten",
      options: {}
    },
    dense: {
      title: "🔗 Dense",
      options: {
        units: { type: "number", default: 128, label: "뉴런 수" },
        activation: {
          type: "select",
          default: "relu",
          options: ["relu", "sigmoid", "tanh", "softmax"],
          label: "활성화 함수"
        }
      }
    }
  };

  // ============= 블록 관리 함수 =============
  function addBlock(type: string) {
    const template = blockTemplates[type];
    if (!template) return;

    const newBlock: Block = {
      id: ++blockCounter,
      type: type,
      x: 100 + Math.random() * 200,
      y: 100 + Math.random() * 200,
      options: {}
    };

    // 기본값 설정
    Object.keys(template.options).forEach((key) => {
      newBlock.options[key] = template.options[key].default;
    });

    blocks = [...blocks, newBlock];
    console.log("블록 추가:", newBlock);
  }

  function removeBlock(id: number) {
    blocks = blocks.filter((b) => b.id !== id);
    connections = connections.filter((c) => c.from !== id && c.to !== id);
    if (selectedBlock?.id === id) selectedBlock = null;
  }

  function selectBlock(block: Block) {
    selectedBlock = block;
  }

  // ============= JSON 코드 생성 =============
  function generateBlockJSON() {
    if (blocks.length === 0) {
      throw new Error("생성할 블록이 없습니다");
    }

    const inputBlocks = blocks.filter((b) => b.type === "input");
    const layerBlocks = blocks.filter((b) => b.type !== "input");

    if (inputBlocks.length === 0) {
      throw new Error("입력 블록이 필요합니다");
    }

    if (layerBlocks.length === 0) {
      throw new Error("최소 하나의 레이어 블록이 필요합니다");
    }

    // JSON 구조 생성
    const codeJson = {
      version: 1,
      inputs: inputBlocks.map((block) => ({
        id: parseInt(block.options.dataset_id) || 1
      })),
      layers: layerBlocks.map((block) => {
        const layer = {
          id: block.id,
          type: block.type,
          options: {} as Record<string, any>
        };

        // 각 레이어 타입별 옵션 처리
        Object.keys(block.options).forEach((key) => {
          let value = block.options[key];

          // 리스트 형태 옵션 처리 (kernel_size, pool_size 등)
          if (["kernel_size", "pool_size", "strides"].includes(key)) {
            if (typeof value === "string" && value.includes(",")) {
              value = value.split(",").map((s: string) => parseInt(s.trim()));
            }
          }

          // 숫자 타입 처리
          if (["filters", "units"].includes(key)) {
            value = parseInt(value) || null;
          }

          // activation이 'none'이면 null로 처리
          if (key === "activation" && value === "none") {
            value = null;
          }

          layer.options[key] = value;
        });

        return layer;
      }),
      compile: {
        optimizer: optimizer,
        loss: lossFunction,
        metrics: [metrics]
      },
      fit: {
        epochs: epochs,
        batch_size: batchSize
      }
    };

    return codeJson;
  }

  // ============= 학습 시작 함수 =============
  async function startTraining() {
    // 블록 유효성 검사
    try {
      generateBlockJSON(); // 유효성 검사용
    } catch (error) {
      alert(`❌ 블록 구성 오류: ${(error as Error).message}`);
      return;
    }

    // 모달 열기 및 상태 초기화
    showModal = true;
    isTraining = true;
    currentPhase = "connecting";
    modalContent = "";
    runId = null;
    progressData = null;
    trainingHistory = [];

    try {
      // 웹소켓 연결
      socket = new WebSocket(WS_URL);

      // 30초 타임아웃 설정
      const initTimer = setTimeout(() => {
        if (socket && socket.readyState !== WebSocket.CLOSED) {
          currentPhase = "error";
          modalContent = "연결 시간이 초과되었습니다";
          socket.close();
          isTraining = false;
        }
      }, 30000);

      socket.onopen = function (event) {
        clearTimeout(initTimer);
        currentPhase = "connecting";

        // 자동으로 블록 데이터 전송
        try {
          const blockData = generateBlockJSON();
          const initPacket = {
            id: "Init",
            code_lang: "keras",
            project: blockData
          };

          socket!.send(JSON.stringify(initPacket));
          console.log("전송된 블록 데이터:", blockData);
        } catch (error) {
          currentPhase = "error";
          modalContent = `블록 전송 오류: ${(error as Error).message}`;
          isTraining = false;
        }
      };

      socket.onmessage = function (event) {
        try {
          const data = JSON.parse(event.data);
          handleWebSocketMessage(data);
        } catch (error) {
          currentPhase = "error";
          modalContent = `메시지 파싱 오류: ${error}`;
          console.error("Message parsing error:", error);
        }
      };

      socket.onclose = function (event) {
        clearTimeout(initTimer);

        if (currentPhase !== "completed" && currentPhase !== "error") {
          currentPhase = "error";
          let closeReason = "";
          if (event.code === 1000) {
            closeReason = "정상 종료";
          } else if (event.code === 1006) {
            closeReason = "서버 연결 실패";
          } else {
            closeReason = `연결 오류 (코드: ${event.code})`;
          }
          modalContent = closeReason;
        }

        isTraining = false;
        console.log("WebSocket 연결 종료:", event);
      };

      socket.onerror = function (error) {
        currentPhase = "error";
        modalContent = "웹소켓 연결 오류 - 서버 상태를 확인해주세요";
        isTraining = false;
        console.error("WebSocket 오류:", error);
      };
    } catch (error) {
      currentPhase = "error";
      modalContent = `웹소켓 초기화 오류: ${error}`;
      isTraining = false;
      console.error("WebSocket 초기화 오류:", error);
    }
  }

  // ============= 모달 닫기 함수 =============
  function closeModal() {
    showModal = false;
    isTraining = false;
    modalContent = "";
    runId = null;
    currentPhase = "connecting";
    progressData = null;
    trainingHistory = [];

    // 웹소켓 연결 해제
    if (socket) {
      socket.close();
      socket = null;
    }
  }

  // ============= 웹소켓 메시지 처리 =============
  function handleWebSocketMessage(data: any) {
    console.log("WebSocket 메시지 수신:", data);

    switch (data.id) {
      case "InitAck":
        runId = data.run_id;
        currentPhase = "training";
        break;

      case "ProgressAck":
        currentPhase = "training";
        progressData = data;

        // 히스토리에 현재 진행 상황 추가 (중복 방지)
        const currentEpoch = data.epochs;
        const currentBatch = data.batches[currentEpoch - 1] || 0;
        const historyKey = `${currentEpoch}-${currentBatch}`;

        if (!trainingHistory.some((h) => h.key === historyKey)) {
          trainingHistory = [
            ...trainingHistory,
            {
              key: historyKey,
              epoch: currentEpoch,
              batch: currentBatch,
              totalBatches: data.total_batches,
              loss: data.loss[currentEpoch - 1],
              acc: data.acc[currentEpoch - 1],
              val_loss: data.val_loss[currentEpoch - 1],
              val_acc: data.val_acc[currentEpoch - 1],
              timestamp: Date.now()
            }
          ];
        }
        break;

      case "ErrorAck":
        currentPhase = "error";
        modalContent = data.message || "알 수 없는 오류가 발생했습니다";
        isTraining = false;
        console.error("학습 오류:", data.message);
        break;

      case "EndAck":
        currentPhase = "completed";
        progressData = data;
        isTraining = false;
        break;

      default:
        console.log("알 수 없는 메시지:", data.id);
    }
  }

  // ============= 시각화 헬퍼 함수 (수정됨) =============
  function calculateOverallProgress() {
    if (
      !progressData ||
      !progressData.epochs ||
      !progressData.total_epochs ||
      !progressData.batches ||
      !progressData.total_batches
    ) {
      return 0;
    }
    const { epochs, total_epochs, batches, total_batches } = progressData;
    const completedEpochs = Math.max(0, epochs - 1);
    const currentBatch = batches[epochs - 1] || 0;
    const totalProgress =
      ((completedEpochs * total_batches + currentBatch) / (total_epochs * total_batches)) * 100;
    return Math.min(100, Math.max(0, totalProgress));
  }

  function formatTime(ms: number): string {
    if (!ms || isNaN(ms)) return "N/A";
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
    return `${Math.floor(ms / 60000)}m ${Math.floor((ms % 60000) / 1000)}s`;
  }

  function getEstimatedTimeRemaining() {
    if (
      !progressData ||
      !progressData.epochs ||
      !progressData.total_epochs ||
      !progressData.batches ||
      !progressData.total_batches
    ) {
      return "N/A";
    }

    const { epochs, total_epochs, batches, total_batches, batch_per_mean_durations } = progressData;
    const currentEpoch = epochs;
    const currentBatch = batches[currentEpoch - 1] || 0;
    const batchMeanDuration =
      (batch_per_mean_durations && batch_per_mean_durations[currentEpoch - 1]) || 5;

    const remainingBatchesInCurrentEpoch = Math.max(0, total_batches - currentBatch);
    const remainingCompleteEpochs = Math.max(0, total_epochs - currentEpoch);
    const totalRemainingBatches =
      remainingBatchesInCurrentEpoch + remainingCompleteEpochs * total_batches;

    return formatTime(totalRemainingBatches * batchMeanDuration);
  }

  // 안전한 값 가져오기 헬퍼 함수
  function safeGetValue(value: any, defaultValue: any = null) {
    return value !== null && value !== undefined ? value : defaultValue;
  }

  function safeFormatPercentage(value: any): string {
    const numValue = safeGetValue(value);
    return numValue !== null ? (numValue * 100).toFixed(2) + "%" : "N/A";
  }

  function safeFormatNumber(value: any, decimals: number = 4): string {
    const numValue = safeGetValue(value);
    return numValue !== null ? numValue.toFixed(decimals) : "N/A";
  }

  // JSON 미리보기를 위한 함수
  function getJSONPreview(): string {
    try {
      const blockData = generateBlockJSON();
      return JSON.stringify(blockData, null, 2);
    } catch (error) {
      return `오류: ${(error as Error).message}`;
    }
  }

  // ============= 컴포넌트 마운트 =============
  onMount(() => {
    console.log("컴포넌트 초기화 완료");

    // 예제 블록 추가
    addBlock("input");
    addBlock("dense");
    addBlock("dense");
  });
</script>

<!-- ============= HTML 템플릿 ============= -->
<div class="container mx-auto p-4">
  <h1 class="mb-6 text-3xl font-bold">블록 기반 머신러닝 학습 시스템</h1>

  <!-- 블록 템플릿 -->
  <div class="mb-6">
    <h2 class="mb-3 text-xl font-semibold">블록 템플릿</h2>
    <div class="flex flex-wrap gap-2">
      {#each Object.entries(blockTemplates) as [type, template]}
        <button
          class="rounded bg-blue-500 px-4 py-2 text-white hover:bg-blue-600"
          onclick={() => addBlock(type)}
        >
          {template.title}
        </button>
      {/each}
    </div>
  </div>

  <!-- 현재 블록 목록 -->
  <div class="mb-6">
    <h2 class="mb-3 text-xl font-semibold">현재 블록 ({blocks.length}개)</h2>
    <div class="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
      {#each blocks as block}
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div
          class="cursor-pointer rounded-lg border p-3 hover:bg-gray-50 {selectedBlock?.id ===
          block.id
            ? 'border-blue-500 bg-blue-50'
            : 'border-gray-300'}"
          onclick={() => selectBlock(block)}
        >
          <div class="flex items-center justify-between">
            <span class="font-medium">{blockTemplates[block.type]?.title || block.type}</span>
            <button
              class="text-xl font-bold text-red-500 hover:text-red-700"
              onclick={(e) => {
                e.stopPropagation();
                removeBlock(block.id);
              }}
            >
              ×
            </button>
          </div>
          <div class="mt-1 text-sm text-gray-600">
            ID: {block.id} | Type: {block.type}
          </div>
        </div>
      {/each}
    </div>
  </div>

  <!-- 설정 -->
  <div class="mb-6 rounded-lg border p-4">
    <h2 class="mb-3 text-xl font-semibold">학습 설정</h2>
    <div class="grid grid-cols-2 gap-4 md:grid-cols-4">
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
      <div>
        <!-- svelte-ignore a11y_label_has_associated_control -->
        <label class="mb-1 block text-sm font-medium">에포크</label>
        <input
          type="number"
          bind:value={epochs}
          min="1"
          max="100"
          class="w-full rounded border p-2"
        />
      </div>
      <div>
        <!-- svelte-ignore a11y_label_has_associated_control -->
        <label class="mb-1 block text-sm font-medium">배치 크기</label>
        <input
          type="number"
          bind:value={batchSize}
          min="1"
          max="1024"
          class="w-full rounded border p-2"
        />
      </div>
    </div>
  </div>

  <!-- 학습하기 버튼 -->
  <div class="mb-6 text-center">
    <button
      class="rounded-lg bg-green-500 px-8 py-4 text-xl font-bold text-white hover:bg-green-600 disabled:opacity-50"
      onclick={startTraining}
      disabled={isTraining}
    >
      {isTraining ? "🔄 학습 중..." : "🚀 학습하기"}
    </button>
  </div>

  <!-- 생성된 JSON 미리보기 -->
  <div class="mb-6">
    <h2 class="mb-3 text-xl font-semibold">생성된 JSON 구조</h2>
    <div class="rounded-lg border bg-gray-100 p-4">
      <pre class="overflow-auto text-sm whitespace-pre-wrap">{getJSONPreview()}</pre>
    </div>
  </div>
</div>

<!-- 시각화 모달창 -->
{#if showModal}
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-sm">
    <div
      class="relative mx-4 max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
    >
      <!-- 모달 헤더 -->
      <div
        class="flex items-center justify-between border-b border-gray-100 bg-gradient-to-r from-blue-50 to-indigo-50 p-6"
      >
        <div class="flex items-center space-x-3">
          {#if currentPhase === "connecting"}
            <div class="h-3 w-3 animate-pulse rounded-full bg-yellow-500"></div>
            <h3 class="text-xl font-semibold text-gray-800">연결 중...</h3>
          {:else if currentPhase === "training"}
            <div class="h-3 w-3 animate-pulse rounded-full bg-blue-500"></div>
            <h3 class="text-xl font-semibold text-gray-800">학습 진행 중</h3>
          {:else if currentPhase === "completed"}
            <div class="h-3 w-3 rounded-full bg-green-500"></div>
            <h3 class="text-xl font-semibold text-gray-800">학습 완료</h3>
          {:else if currentPhase === "error"}
            <div class="h-3 w-3 rounded-full bg-red-500"></div>
            <h3 class="text-xl font-semibold text-gray-800">오류 발생</h3>
          {/if}
        </div>
        <!-- svelte-ignore a11y_consider_explicit_label -->
        <button
          class="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-500 transition-colors duration-200 hover:bg-gray-200 hover:text-gray-700"
          onclick={closeModal}
        >
          <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M6 18L18 6M6 6l12 12"
            ></path>
          </svg>
        </button>
      </div>

      <!-- 모달 내용 -->
      <div class="max-h-[70vh] overflow-auto p-6">
        {#if currentPhase === "connecting"}
          <!-- 연결 중 화면 -->
          <div class="py-12 text-center">
            <div
              class="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-blue-100"
            >
              <div
                class="h-8 w-8 animate-spin rounded-full border-2 border-blue-500 border-t-transparent"
              ></div>
            </div>
            <h4 class="mb-2 text-lg font-semibold text-gray-800">서버에 연결 중...</h4>
            <p class="text-gray-600">잠시만 기다려주세요</p>
          </div>
        {:else if currentPhase === "training" && progressData}
          <!-- 학습 진행 중 화면 -->
          <div class="space-y-6">
            <!-- Run ID -->
            {#if runId}
              <div class="rounded-lg bg-gray-50 p-4">
                <p class="text-sm text-gray-600">
                  Run ID: <span class="font-mono font-semibold">{runId}</span>
                </p>
              </div>
            {/if}

            <!-- 전체 진행률 -->
            <div class="rounded-xl border border-gray-200 bg-white p-6">
              <div class="mb-4 flex items-center justify-between">
                <h4 class="text-lg font-semibold text-gray-800">📊 전체 진행률</h4>
                <span class="text-2xl font-bold text-blue-600"
                  >{safeFormatNumber(calculateOverallProgress(), 1)}%</span
                >
              </div>
              <div class="mb-4 h-3 w-full rounded-full bg-gray-200">
                <div
                  class="h-3 rounded-full bg-blue-500 transition-all duration-300"
                  style="width: {calculateOverallProgress()}%"
                ></div>
              </div>
              <div class="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p class="text-gray-600">
                    에포크: <span class="font-semibold"
                      >{safeGetValue(progressData?.epochs, 0)}/{safeGetValue(
                        progressData?.total_epochs,
                        0
                      )}</span
                    >
                  </p>
                </div>
                <div>
                  <p class="text-gray-600">
                    배치: <span class="font-semibold"
                      >{safeGetValue(
                        progressData?.batches?.[progressData?.epochs - 1],
                        0
                      )}/{safeGetValue(progressData?.total_batches, 0)}</span
                    >
                  </p>
                </div>
              </div>
            </div>

            <!-- 현재 성능 지표 -->
            <div class="grid grid-cols-2 gap-4">
              <div
                class="rounded-xl border border-blue-200 bg-gradient-to-br from-blue-50 to-blue-100 p-4"
              >
                <div class="flex items-center justify-between">
                  <div>
                    <p class="text-sm font-medium text-blue-600">훈련 정확도</p>
                    <p class="text-xl font-bold text-blue-900">
                      {safeFormatPercentage(progressData?.acc?.[progressData?.epochs - 1])}
                    </p>
                  </div>
                  <div class="flex h-10 w-10 items-center justify-center rounded-full bg-blue-500">
                    <svg
                      class="h-5 w-5 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                      ></path>
                    </svg>
                  </div>
                </div>
              </div>

              <div
                class="rounded-xl border border-green-200 bg-gradient-to-br from-green-50 to-green-100 p-4"
              >
                <div class="flex items-center justify-between">
                  <div>
                    <p class="text-sm font-medium text-green-600">검증 정확도</p>
                    <p class="text-xl font-bold text-green-900">
                      {safeFormatPercentage(progressData?.val_acc?.[progressData?.epochs - 1])}
                    </p>
                  </div>
                  <div class="flex h-10 w-10 items-center justify-center rounded-full bg-green-500">
                    <svg
                      class="h-5 w-5 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M5 13l4 4L19 7"
                      ></path>
                    </svg>
                  </div>
                </div>
              </div>

              <div
                class="rounded-xl border border-red-200 bg-gradient-to-br from-red-50 to-red-100 p-4"
              >
                <div class="flex items-center justify-between">
                  <div>
                    <p class="text-sm font-medium text-red-600">훈련 손실</p>
                    <p class="text-xl font-bold text-red-900">
                      {safeFormatNumber(progressData?.loss?.[progressData?.epochs - 1])}
                    </p>
                  </div>
                  <div class="flex h-10 w-10 items-center justify-center rounded-full bg-red-500">
                    <svg
                      class="h-5 w-5 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6"
                      ></path>
                    </svg>
                  </div>
                </div>
              </div>

              <div
                class="rounded-xl border border-amber-200 bg-gradient-to-br from-amber-50 to-amber-100 p-4"
              >
                <div class="flex items-center justify-between">
                  <div>
                    <p class="text-sm font-medium text-amber-600">예상 남은 시간</p>
                    <p class="text-xl font-bold text-amber-900">{getEstimatedTimeRemaining()}</p>
                  </div>
                  <div class="flex h-10 w-10 items-center justify-center rounded-full bg-amber-500">
                    <svg
                      class="h-5 w-5 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                      ></path>
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            <!-- 에포크별 성능 차트 (간단한 바 차트) -->
            <div class="rounded-xl border border-gray-200 bg-white p-6">
              <h4 class="mb-4 text-lg font-semibold text-gray-800">📈 에포크별 정확도 변화</h4>
              <div class="flex h-32 items-end space-x-2">
                {#each Array(safeGetValue(progressData?.epochs, 0)) as _, i}
                  {@const accValue = safeGetValue(progressData?.acc?.[i])}
                  {#if accValue !== null}
                    <div class="flex flex-1 flex-col items-center">
                      <div
                        class="w-full rounded-t bg-blue-500 transition-all duration-300"
                        style="height: {Math.max(1, accValue * 100)}%"
                      ></div>
                      <span class="mt-1 text-xs text-gray-600">E{i + 1}</span>
                    </div>
                  {/if}
                {/each}
              </div>
            </div>

            <!-- 실시간 로그 -->
            <div
              class="max-h-40 overflow-y-auto rounded-xl bg-gray-900 p-4 font-mono text-sm text-green-400"
            >
              <div class="mb-2 text-gray-500">실시간 학습 로그:</div>
              {#each trainingHistory.slice(-5) as history}
                <div class="mb-1">
                  [{new Date(history.timestamp).toLocaleTimeString()}] E{history.epoch} B{history.batch}/{history.totalBatches}
                  - loss: {safeFormatNumber(history.loss)}, acc: {safeFormatPercentage(history.acc)}
                </div>
              {/each}
            </div>
          </div>
        {:else if currentPhase === "completed" && progressData}
          <!-- 학습 완료 화면 -->
          <div class="py-8 text-center">
            <div
              class="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-green-100"
            >
              <svg
                class="h-8 w-8 text-green-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M5 13l4 4L19 7"
                ></path>
              </svg>
            </div>
            <h4 class="mb-2 text-2xl font-bold text-gray-800">🎉 학습 완료!</h4>
            <p class="mb-6 text-gray-600">모든 에포크가 성공적으로 완료되었습니다</p>

            {#if runId}
              <div class="mb-6 rounded-lg bg-gray-50 p-4">
                <p class="text-sm text-gray-600">
                  Run ID: <span class="font-mono font-semibold">{runId}</span>
                </p>
              </div>
            {/if}

            <!-- 최종 결과 요약 -->
            <div class="mx-auto grid max-w-md grid-cols-2 gap-4">
              <div class="rounded-lg bg-blue-50 p-4">
                <p class="text-sm font-medium text-blue-600">최종 훈련 정확도</p>
                <p class="text-2xl font-bold text-blue-900">
                  {safeFormatPercentage(progressData?.acc?.[progressData?.acc?.length - 1])}
                </p>
              </div>
              <div class="rounded-lg bg-green-50 p-4">
                <p class="text-sm font-medium text-green-600">최종 검증 정확도</p>
                <p class="text-2xl font-bold text-green-900">
                  {safeFormatPercentage(progressData?.val_acc?.[progressData?.val_acc?.length - 1])}
                </p>
              </div>
            </div>
          </div>
        {:else if currentPhase === "error"}
          <!-- 오류 화면 -->
          <div class="py-12 text-center">
            <div
              class="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-red-100"
            >
              <svg
                class="h-8 w-8 text-red-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M6 18L6 6M6 6l12 12"
                ></path>
              </svg>
            </div>
            <h4 class="mb-2 text-lg font-semibold text-gray-800">❌ 오류 발생</h4>
            <p
              class="mx-auto max-w-md rounded-lg border border-red-200 bg-red-50 p-4 text-gray-600"
            >
              {modalContent || "알 수 없는 오류가 발생했습니다"}
            </p>
          </div>
        {/if}
      </div>

      <!-- 하단 버튼 -->
      <div class="border-t border-gray-100 bg-gray-50/50 px-6 pb-6">
        {#if isTraining}
          <div class="flex items-center justify-center space-x-3 p-4">
            <div class="relative">
              <div
                class="h-6 w-6 animate-spin rounded-full border-2 border-blue-200 border-t-blue-500"
              ></div>
              <div
                class="absolute inset-0 h-6 w-6 animate-ping rounded-full border border-blue-300 opacity-20"
              ></div>
            </div>
            <span class="text-sm font-medium text-blue-700">학습 진행 중...</span>
          </div>
        {:else}
          <button
            class="w-full transform rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 px-4 py-3 font-medium text-white transition-all duration-200 hover:scale-[1.02] hover:from-blue-600 hover:to-indigo-700 active:scale-[0.98]"
            onclick={closeModal}
          >
            확인
          </button>
        {/if}
      </div>
    </div>
  </div>
{/if}
