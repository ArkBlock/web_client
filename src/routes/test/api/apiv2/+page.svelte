<!-- +page.svelte - WebSocket API & 실시간 학습 모니터링 
테스트 버전v2 - 활용 예정
-->
<script lang="ts">
  import { onMount } from "svelte";

  /* eslint-disable */

  // ============= 1. 타입 정의 =============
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

  interface ProgressData {
    epochs: number;
    total_epochs: number;
    batches: (number | null)[];
    total_batches: number;
    epoch_total_durations: (number | null)[];
    batch_per_durations: (number | null)[];
    loss: (number | null)[];
    acc: (number | null)[];
    val_loss: (number | null)[];
    val_acc: (number | null)[];
  }

  interface EndData {
    duration: number;
    loss: number[];
    acc: number[];
    val_loss: number[];
    val_acc: number[];
  }

  // ============= 2. 상태 변수 =============
  let blocks: Block[] = [];
  let connections: Connection[] = [];
  let selectedBlock: Block | null = null;
  let blockCounter = 0;

  // WebSocket 관련 상태
  let isConnected = false;
  let isLoading = false;
  let socket: WebSocket | null = null;
  let runId: string | null = null;

  // 학습 상태
  let trainingStatus: "waiting" | "initializing" | "training" | "completed" | "error" = "waiting";
  let currentProgress: ProgressData | null = null;
  let finalResults: EndData | null = null;

  // UI 상태
  let apiResponse = "";
  let showDetailedMetrics = false;

  // 설정값
  let optimizer = "adam";
  let lossFunction = "sparse_categorical_crossentropy";
  let metrics = "accuracy";
  //let epochs = 10;
  //let batchSize = 128;

  // WebSocket API 엔드포인트
  const WS_URL = "wss://api-dev.bit41.net/ws/train";

  // ============= 3. 블록 템플릿 =============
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

  // ============= 4. 블록 관리 함수 =============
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

  function clearAllBlocks() {
    blocks = [];
    connections = [];
    selectedBlock = null;
    blockCounter = 0;
  }

  // ============= 5. JSON 코드 생성 =============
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
      }
      // fit: {
      //   epochs: epochs,
      //   batch_size: batchSize
      // }
    };

    return codeJson;
  }

  // ============= 6. WebSocket 통신 =============
  function connectWebSocket() {
    if (socket && socket.readyState === WebSocket.OPEN) {
      apiResponse = "이미 웹소켓에 연결되어 있습니다";
      return;
    }

    try {
      apiResponse = "웹소켓 연결 중...";
      trainingStatus = "waiting";
      socket = new WebSocket(WS_URL);

      // 15초 타임아웃 설정
      const initTimer = setTimeout(() => {
        if (socket && socket.readyState !== WebSocket.CLOSED) {
          apiResponse = "15초 내에 연결이 완료되지 않아 종료합니다";
          socket.close();
        }
      }, 15000);

      socket.onopen = function (event) {
        clearTimeout(initTimer);
        isConnected = true;
        apiResponse = "웹소켓 연결 성공 - 블록 데이터를 전송할 수 있습니다";
        console.log("WebSocket 연결 성공");
      };

      socket.onmessage = function (event) {
        try {
          const data = JSON.parse(event.data);
          handleWebSocketMessage(data);
        } catch (error) {
          apiResponse = `메시지 파싱 오류: ${error}`;
          console.error("Message parsing error:", error);
        }
      };

      socket.onclose = function (event) {
        clearTimeout(initTimer);
        isConnected = false;
        runId = null;
        trainingStatus = "waiting";

        let closeReason = "";
        if (event.code === 1000) {
          closeReason = "정상 종료";
        } else if (event.code === 1006) {
          closeReason = "비정상 종료 (서버 연결 실패)";
        } else {
          closeReason = `종료 코드: ${event.code}`;
        }

        apiResponse = `웹소켓 연결 종료 - ${closeReason}`;
        console.log("WebSocket 연결 종료:", event);
      };

      socket.onerror = function (error) {
        isConnected = false;
        trainingStatus = "error";
        apiResponse = "웹소켓 연결 오류 - 서버 상태를 확인해주세요";
        console.error("WebSocket 오류:", error);
      };
    } catch (error) {
      trainingStatus = "error";
      apiResponse = `웹소켓 초기화 오류: ${error}`;
      console.error("WebSocket 초기화 오류:", error);
    }
  }

  function disconnectWebSocket() {
    if (socket) {
      socket.close();
      socket = null;
      isConnected = false;
      runId = null;
      trainingStatus = "waiting";
      currentProgress = null;
      finalResults = null;
      apiResponse = "웹소켓 연결 해제됨";
    }
  }

  function handleWebSocketMessage(data: any) {
    console.log("WebSocket 메시지 수신:", data);

    switch (data.id) {
      case "InitAck":
        runId = data.run_id;
        trainingStatus = "initializing";
        apiResponse = `학습 초기화 완료 (Run ID: ${runId})`;
        break;

      case "ProgressAck":
        trainingStatus = "training";
        currentProgress = data as ProgressData;
        apiResponse = `학습 진행 중... 에포크 ${data.epochs}/${data.total_epochs}`;
        break;

      case "EndAck":
        trainingStatus = "completed";
        finalResults = data as EndData;
        apiResponse = `학습 완료! 총 소요 시간: ${(data.duration / 1000).toFixed(2)}초`;
        break;

      default:
        apiResponse = `알 수 없는 메시지: ${data.id}`;
    }
  }

  async function sendBlocksToServer() {
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      apiResponse = "먼저 웹소켓에 연결해주세요";
      return;
    }

    try {
      const blockData = generateBlockJSON();

      const initPacket = {
        id: "Init",
        code_lang: "Keras",
        code: JSON.stringify(blockData)
      };

      socket.send(JSON.stringify(initPacket));
      trainingStatus = "initializing";
      currentProgress = null;
      finalResults = null;
      apiResponse = "블록 데이터 전송됨 - 학습 시작 요청 전송";
      console.log("전송된 블록 데이터:", blockData);
    } catch (error) {
      trainingStatus = "error";
      apiResponse = `블록 전송 오류: ${(error as Error).message}`;
    }
  }

  // ============= 7. 유틸리티 함수 =============
  function validateBlocks(): string | null {
    if (blocks.length === 0) {
      return "생성할 블록이 없습니다";
    }

    const inputBlocks = blocks.filter((b) => b.type === "input");
    const layerBlocks = blocks.filter((b) => b.type !== "input");

    if (inputBlocks.length === 0) {
      return "입력 블록이 필요합니다";
    }

    if (layerBlocks.length === 0) {
      return "최소 하나의 레이어 블록이 필요합니다";
    }

    return null;
  }

  function previewJSON() {
    const error = validateBlocks();
    if (error) {
      apiResponse = `검증 오류: ${error}`;
      return;
    }

    try {
      const blockData = generateBlockJSON();
      apiResponse = `JSON 미리보기 완료`;
    } catch (error) {
      apiResponse = `JSON 생성 오류: ${(error as Error).message}`;
    }
  }

  function getJSONPreview(): string {
    try {
      const blockData = generateBlockJSON();
      return JSON.stringify(blockData, null, 2);
    } catch (error) {
      return `오류: ${(error as Error).message}`;
    }
  }

  function getProgressPercentage(): number {
    if (!currentProgress) return 0;
    return (currentProgress.epochs / currentProgress.total_epochs) * 100;
  }

  function getBatchProgress(): number {
    if (!currentProgress) return 0;
    const currentEpoch = currentProgress.epochs - 1;
    const currentBatch = currentProgress.batches[currentEpoch] || 0;
    return (currentBatch / currentProgress.total_batches) * 100;
  }

  function formatDuration(ms: number): string {
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}초`;
    return `${(ms / 60000).toFixed(1)}분`;
  }

  // ============= 8. 컴포넌트 마운트 =============
  onMount(() => {
    console.log("컴포넌트 초기화 완료");

    // 예제 블록 추가
    addBlock("input");
    addBlock("conv_2d");
    addBlock("flatten");
    addBlock("dense");
  });
</script>

<!-- ============= 9. HTML 템플릿 ============= -->
<div class="container mx-auto max-w-7xl p-4">
  <h1 class="mb-6 text-3xl font-bold">🧠 딥러닝 블록 코딩 & 실시간 학습 모니터링</h1>

  <!-- 연결 상태 및 학습 상태 -->
  <div class="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2">
    <!-- WebSocket 연결 상태 -->
    <div
      class="rounded-lg border p-4 {isConnected
        ? 'border-green-300 bg-green-50'
        : 'border-gray-300 bg-gray-50'}"
    >
      <div class="flex items-center gap-3">
        <div class="h-3 w-3 rounded-full {isConnected ? 'bg-green-500' : 'bg-red-500'}"></div>
        <span class="font-medium">웹소켓: {isConnected ? "연결됨" : "연결 안됨"}</span>
      </div>
      {#if runId}
        <div class="mt-2 text-sm text-gray-600">Run ID: {runId}</div>
      {/if}
    </div>

    <!-- 학습 상태 -->
    <div
      class="rounded-lg border p-4
      {trainingStatus === 'training'
        ? 'border-blue-300 bg-blue-50'
        : trainingStatus === 'completed'
          ? 'border-green-300 bg-green-50'
          : trainingStatus === 'error'
            ? 'border-red-300 bg-red-50'
            : 'border-gray-300 bg-gray-50'}"
    >
      <div class="flex items-center gap-3">
        <div
          class="h-3 w-3 rounded-full
          {trainingStatus === 'training'
            ? 'animate-pulse bg-blue-500'
            : trainingStatus === 'completed'
              ? 'bg-green-500'
              : trainingStatus === 'error'
                ? 'bg-red-500'
                : 'bg-gray-500'}"
        ></div>
        <span class="font-medium">
          {trainingStatus === "waiting"
            ? "대기 중"
            : trainingStatus === "initializing"
              ? "초기화 중"
              : trainingStatus === "training"
                ? "학습 중"
                : trainingStatus === "completed"
                  ? "학습 완료"
                  : "오류"}
        </span>
      </div>
    </div>
  </div>

  <!-- 실시간 학습 진행도 -->
  {#if currentProgress}
    <div class="mb-6 rounded-lg border bg-white p-6">
      <h2 class="mb-4 flex items-center gap-2 text-xl font-semibold">
        📊 실시간 학습 진행도
        <button
          class="rounded bg-gray-100 px-3 py-1 text-sm hover:bg-gray-200"
          on:click={() => (showDetailedMetrics = !showDetailedMetrics)}
        >
          {showDetailedMetrics ? "간단히" : "상세히"}
        </button>
      </h2>

      <!-- 에포크 진행도 -->
      <div class="mb-4">
        <div class="mb-2 flex items-center justify-between">
          <span class="font-medium">에포크 진행도</span>
          <span class="text-sm text-gray-600">
            {currentProgress.epochs}/{currentProgress.total_epochs} ({getProgressPercentage().toFixed(
              1
            )}%)
          </span>
        </div>
        <div class="h-2 w-full rounded-full bg-gray-200">
          <div
            class="h-2 rounded-full bg-blue-500 transition-all duration-300"
            style="width: {getProgressPercentage()}%"
          ></div>
        </div>
      </div>

      <!-- 배치 진행도 -->
      <div class="mb-4">
        <div class="mb-2 flex items-center justify-between">
          <span class="font-medium">현재 에포크 배치 진행도</span>
          <span class="text-sm text-gray-600">
            {currentProgress.batches[currentProgress.epochs - 1] ||
              0}/{currentProgress.total_batches} ({getBatchProgress().toFixed(1)}%)
          </span>
        </div>
        <div class="h-2 w-full rounded-full bg-gray-200">
          <div
            class="h-2 rounded-full bg-green-500 transition-all duration-300"
            style="width: {getBatchProgress()}%"
          ></div>
        </div>
      </div>

      <!-- 현재 메트릭 -->
      <div class="mb-4 grid grid-cols-2 gap-4 md:grid-cols-4">
        <div class="rounded bg-gray-50 p-3 text-center">
          <div class="text-sm text-gray-600">손실 (Loss)</div>
          <div class="text-lg font-bold text-red-600">
            {currentProgress.loss[currentProgress.epochs - 1]?.toFixed(4) || "N/A"}
          </div>
        </div>
        <div class="rounded bg-gray-50 p-3 text-center">
          <div class="text-sm text-gray-600">정확도 (Acc)</div>
          <div class="text-lg font-bold text-blue-600">
            {currentProgress.acc[currentProgress.epochs - 1]
              ? (currentProgress.acc[currentProgress.epochs - 1]! * 100).toFixed(2) + "%"
              : "N/A"}
          </div>
        </div>
        <div class="rounded bg-gray-50 p-3 text-center">
          <div class="text-sm text-gray-600">검증 손실</div>
          <div class="text-lg font-bold text-orange-600">
            {currentProgress.val_loss[currentProgress.epochs - 1]?.toFixed(4) || "N/A"}
          </div>
        </div>
        <div class="rounded bg-gray-50 p-3 text-center">
          <div class="text-sm text-gray-600">검증 정확도</div>
          <div class="text-lg font-bold text-green-600">
            {currentProgress.val_acc[currentProgress.epochs - 1]
              ? (currentProgress.val_acc[currentProgress.epochs - 1]! * 100).toFixed(2) + "%"
              : "N/A"}
          </div>
        </div>
      </div>

      <!-- 상세 메트릭 테이블 -->
      {#if showDetailedMetrics}
        <div class="mt-4 overflow-x-auto">
          <table class="w-full border-collapse border border-gray-300 text-sm">
            <thead>
              <tr class="bg-gray-100">
                <th class="border border-gray-300 px-2 py-1">에포크</th>
                <th class="border border-gray-300 px-2 py-1">배치</th>
                <th class="border border-gray-300 px-2 py-1">손실</th>
                <th class="border border-gray-300 px-2 py-1">정확도</th>
                <th class="border border-gray-300 px-2 py-1">검증 손실</th>
                <th class="border border-gray-300 px-2 py-1">검증 정확도</th>
                <th class="border border-gray-300 px-2 py-1">소요 시간</th>
              </tr>
            </thead>
            <tbody>
              {#each Array(currentProgress.total_epochs) as _, i}
                <tr class={i < currentProgress.epochs ? "bg-white" : "bg-gray-50"}>
                  <td class="border border-gray-300 px-2 py-1 text-center">{i + 1}</td>
                  <td class="border border-gray-300 px-2 py-1 text-center">
                    {currentProgress.batches[i] || "-"}/{currentProgress.total_batches}
                  </td>
                  <td class="border border-gray-300 px-2 py-1 text-center">
                    {currentProgress.loss[i]?.toFixed(4) || "-"}
                  </td>
                  <td class="border border-gray-300 px-2 py-1 text-center">
                    {currentProgress.acc[i] ? (currentProgress.acc[i] * 100).toFixed(2) + "%" : "-"}
                  </td>
                  <td class="border border-gray-300 px-2 py-1 text-center">
                    {currentProgress.val_loss[i]?.toFixed(4) || "-"}
                  </td>
                  <td class="border border-gray-300 px-2 py-1 text-center">
                    {currentProgress.val_acc[i]
                      ? (currentProgress.val_acc[i] * 100).toFixed(2) + "%"
                      : "-"}
                  </td>
                  <td class="border border-gray-300 px-2 py-1 text-center">
                    {currentProgress.epoch_total_durations[i]
                      ? formatDuration(currentProgress.epoch_total_durations[i])
                      : "-"}
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {/if}
    </div>
  {/if}

  <!-- 최종 결과 -->
  {#if finalResults}
    <div class="mb-6 rounded-lg border border-green-300 bg-green-50 p-6">
      <h2 class="mb-4 text-xl font-semibold text-green-800">🎉 학습 완료 결과</h2>

      <div class="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
        <div class="rounded border bg-white p-3 text-center">
          <div class="text-sm text-gray-600">총 소요 시간</div>
          <div class="text-lg font-bold text-gray-800">
            {formatDuration(finalResults.duration)}
          </div>
        </div>
        <div class="rounded border bg-white p-3 text-center">
          <div class="text-sm text-gray-600">최종 손실</div>
          <div class="text-lg font-bold text-red-600">
            {finalResults.loss[finalResults.loss.length - 1]?.toFixed(4)}
          </div>
        </div>
        <div class="rounded border bg-white p-3 text-center">
          <div class="text-sm text-gray-600">최종 정확도</div>
          <div class="text-lg font-bold text-blue-600">
            {(finalResults.acc[finalResults.acc.length - 1] * 100).toFixed(2)}%
          </div>
        </div>
        <div class="rounded border bg-white p-3 text-center">
          <div class="text-sm text-gray-600">최종 검증 손실</div>
          <div class="text-lg font-bold text-orange-600">
            {finalResults.val_loss[finalResults.val_loss.length - 1]?.toFixed(4)}
          </div>
        </div>
        <div class="rounded border bg-white p-3 text-center">
          <div class="text-sm text-gray-600">최종 검증 정확도</div>
          <div class="text-lg font-bold text-green-600">
            {(finalResults.val_acc[finalResults.val_acc.length - 1] * 100).toFixed(2)}%
          </div>
        </div>
      </div>

      <!-- 에포크별 결과 -->
      <div class="mt-4 overflow-x-auto">
        <h3 class="mb-2 text-lg font-medium">에포크별 상세 결과</h3>
        <table class="w-full border-collapse border border-gray-300 text-sm">
          <thead>
            <tr class="bg-gray-100">
              <th class="border border-gray-300 px-2 py-1">에포크</th>
              <th class="border border-gray-300 px-2 py-1">손실</th>
              <th class="border border-gray-300 px-2 py-1">정확도</th>
              <th class="border border-gray-300 px-2 py-1">검증 손실</th>
              <th class="border border-gray-300 px-2 py-1">검증 정확도</th>
            </tr>
          </thead>
          <tbody>
            {#each finalResults.loss as loss, i}
              <tr class="bg-white">
                <td class="border border-gray-300 px-2 py-1 text-center">{i + 1}</td>
                <td class="border border-gray-300 px-2 py-1 text-center">{loss.toFixed(4)}</td>
                <td class="border border-gray-300 px-2 py-1 text-center"
                  >{(finalResults.acc[i] * 100).toFixed(2)}%</td
                >
                <td class="border border-gray-300 px-2 py-1 text-center"
                  >{finalResults.val_loss[i].toFixed(4)}</td
                >
                <td class="border border-gray-300 px-2 py-1 text-center"
                  >{(finalResults.val_acc[i] * 100).toFixed(2)}%</td
                >
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>
  {/if}

  <!-- 블록 템플릿 -->
  <div class="mb-6">
    <h2 class="mb-3 text-xl font-semibold">🧩 블록 템플릿</h2>
    <div class="flex flex-wrap gap-2">
      {#each Object.entries(blockTemplates) as [type, template]}
        <button
          class="rounded bg-blue-500 px-4 py-2 text-white transition-colors hover:bg-blue-600"
          on:click={() => addBlock(type)}
        >
          {template.title}
        </button>
      {/each}
      <button
        class="rounded bg-red-500 px-4 py-2 text-white transition-colors hover:bg-red-600"
        on:click={clearAllBlocks}
      >
        🗑️ 모두 삭제
      </button>
    </div>
  </div>

  <!-- 현재 블록 목록 -->
  <div class="mb-6">
    <h2 class="mb-3 text-xl font-semibold">📦 현재 블록 ({blocks.length}개)</h2>
    <div class="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
      {#each blocks as block}
        <div
          class="cursor-pointer rounded-lg border p-3 transition-colors hover:bg-gray-50 {selectedBlock?.id ===
          block.id
            ? 'border-blue-500 bg-blue-50'
            : 'border-gray-300'}"
          role="button"
          tabindex="0"
          on:click={() => selectBlock(block)}
          on:keydown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              selectBlock(block);
            }
          }}
        >
          <div class="flex items-center justify-between">
            <span class="font-medium">{blockTemplates[block.type]?.title || block.type}</span>
            <button
              class="ml-2 p-1 text-red-500 transition-colors hover:text-red-700"
              on:click|stopPropagation={() => removeBlock(block.id)}
              title="블록 삭제"
            >
              ✕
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
    <h2 class="mb-3 text-xl font-semibold">⚙️ 학습 설정</h2>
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
      <!-- <div>
         svelte-ignore a11y_label_has_associated_control 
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
         svelte-ignore a11y_label_has_associated_control 
        <label class="mb-1 block text-sm font-medium">배치 크기</label>
        <input
          type="number"
          bind:value={batchSize}
          min="1"
          max="1024"
          class="w-full rounded border p-2"
        />
      </div>
      -->
    </div>
  </div>

  <!-- API 제어 버튼 -->
  <div class="mb-6">
    <h2 class="mb-3 text-xl font-semibold">🚀 WebSocket API 제어</h2>
    <div class="flex flex-wrap gap-3">
      <button
        class="rounded bg-blue-500 px-4 py-2 text-white transition-colors hover:bg-blue-600 disabled:opacity-50"
        on:click={connectWebSocket}
        disabled={isConnected}
      >
        🔌 웹소켓 연결
      </button>

      <button
        class="rounded bg-red-500 px-4 py-2 text-white transition-colors hover:bg-red-600 disabled:opacity-50"
        on:click={disconnectWebSocket}
        disabled={!isConnected}
      >
        🔌 웹소켓 해제
      </button>

      <button
        class="rounded bg-gray-500 px-4 py-2 text-white transition-colors hover:bg-gray-600"
        on:click={previewJSON}
      >
        📋 JSON 미리보기
      </button>

      <button
        class="rounded bg-green-500 px-4 py-2 text-white transition-colors hover:bg-green-600 disabled:opacity-50"
        on:click={sendBlocksToServer}
        disabled={!isConnected || isLoading || trainingStatus === "training"}
      >
        🚀 블록 전송 & 학습 시작
      </button>
    </div>
  </div>

  <!-- API 응답 표시 -->
  <div class="mb-6">
    <h2 class="mb-3 text-xl font-semibold">📡 API 응답</h2>
    <div class="rounded-lg border bg-gray-100 p-4">
      <pre class="text-sm whitespace-pre-wrap">{apiResponse || "응답 대기 중..."}</pre>
    </div>
  </div>

  <!-- 생성된 JSON 미리보기 -->
  <div class="mb-6">
    <h2 class="mb-3 text-xl font-semibold">📄 생성된 JSON 구조</h2>
    <div class="rounded-lg border bg-gray-100 p-4">
      <pre class="max-h-96 overflow-auto text-sm whitespace-pre-wrap">{getJSONPreview()}</pre>
    </div>
  </div>
</div>
