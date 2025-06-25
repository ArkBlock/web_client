<!-- +page.svelte - 완전한 REST API & JSON 전송 예제 
테스트 버전 1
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

  interface APIResponse {
    success: boolean;
    data?: any;
    error?: string;
    run_id?: string;
  }

  // ============= 상태 변수 =============
  let blocks: Block[] = [];
  let connections: Connection[] = [];
  let selectedBlock: Block | null = null;
  let blockCounter = 0;

  // API 관련 상태
  let isConnected = false;
  let isLoading = false;
  let apiResponse = "";
  let socket: WebSocket | null = null;
  let runId: string | null = null;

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

  // ============= WebSocket 통신 전용 =============
  async function sendBlocksToServer() {
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      apiResponse = "먼저 웹소켓에 연결해주세요";
      return;
    }

    try {
      const blockData = generateBlockJSON();

      const initPacket = {
        id: "Init",
        code_lang: "keras",
        code: JSON.stringify(blockData)
      };

      socket.send(JSON.stringify(initPacket));
      apiResponse = "블록 데이터 전송됨 - 학습 시작 요청 전송";
      console.log("전송된 블록 데이터:", blockData);
    } catch (error) {
      apiResponse = `블록 전송 오류: ${(error as Error).message}`;
    }
  }

  // ============= WebSocket 통신 =============
  function connectWebSocket() {
    if (socket && socket.readyState === WebSocket.OPEN) {
      apiResponse = "이미 웹소켓에 연결되어 있습니다";
      return;
    }

    try {
      apiResponse = "웹소켓 연결 중...";
      socket = new WebSocket(WS_URL);

      // 30초 타임아웃 설정
      const initTimer = setTimeout(() => {
        if (socket && socket.readyState !== WebSocket.CLOSED) {
          apiResponse = "30초 내에 연결이 완료되지 않아 종료합니다";
          socket.close();
        }
      }, 30000);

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
        apiResponse = "웹소켓 연결 오류 - 서버 상태를 확인해주세요";
        console.error("WebSocket 오류:", error);
      };
    } catch (error) {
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
      apiResponse = "웹소켓 연결 해제됨";
    }
  }

  function handleWebSocketMessage(data: any) {
    console.log("WebSocket 메시지 수신:", data);

    switch (data.id) {
      case "InitAck":
        runId = data.run_id;
        apiResponse = `✅ 학습 초기화 완료\nRun ID: ${runId}`;
        break;

      case "ProgressAck":
        const currentEpoch = data.epochs;
        const totalEpochs = data.total_epochs;
        const currentBatch = data.batches[currentEpoch - 1] || 0;
        const totalBatches = data.total_batches;
        const loss = data.loss[currentEpoch - 1];
        const acc = data.acc[currentEpoch - 1];
        const valLoss = data.val_loss[currentEpoch - 1];
        const valAcc = data.val_acc[currentEpoch - 1];

        apiResponse =
          `📊 학습 진행 중...\n` +
          `에포크: ${currentEpoch}/${totalEpochs}\n` +
          `배치: ${currentBatch}/${totalBatches}\n` +
          `손실: ${loss?.toFixed(4) || "N/A"}\n` +
          `정확도: ${acc?.toFixed(4) || "N/A"}\n` +
          `검증 손실: ${valLoss?.toFixed(4) || "N/A"}\n` +
          `검증 정확도: ${valAcc?.toFixed(4) || "N/A"}`;
        break;

      case "EndAck":
        const finalLoss = data.loss[data.loss.length - 1];
        const finalAcc = data.acc[data.acc.length - 1];
        const finalValLoss = data.val_loss[data.val_loss.length - 1];
        const finalValAcc = data.val_acc[data.val_acc.length - 1];

        apiResponse =
          `🎉 학습 완료!\n` +
          `총 시간: ${data.duration}ms\n` +
          `최종 손실: ${finalLoss?.toFixed(4) || "N/A"}\n` +
          `최종 정확도: ${finalAcc?.toFixed(4) || "N/A"}\n` +
          `최종 검증 손실: ${finalValLoss?.toFixed(4) || "N/A"}\n` +
          `최종 검증 정확도: ${finalValAcc?.toFixed(4) || "N/A"}`;
        break;

      default:
        apiResponse = `❓ 알 수 없는 메시지: ${data.id}`;
    }
  }

  // ============= API 요청 함수들 =============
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
      apiResponse = `❌ 검증 오류: ${error}`;
      return;
    }

    try {
      const blockData = generateBlockJSON();
      apiResponse = `📋 JSON 미리보기:\n${JSON.stringify(blockData, null, 2)}`;
    } catch (error) {
      apiResponse = `❌ JSON 생성 오류: ${(error as Error).message}`;
    }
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
    addBlock("conv_2d");
    addBlock("flatten");
    addBlock("dense");
  });
</script>

<!-- ============= HTML 템플릿 ============= -->
<div class="container mx-auto p-4">
  <h1 class="mb-6 text-3xl font-bold">블록 기반 WebSocket API & JSON 전송 시스템</h1>

  <!-- 연결 상태 표시 -->
  <div
    class="mb-4 rounded-lg border p-4 {isConnected
      ? 'border-green-300 bg-green-50'
      : 'border-gray-300 bg-gray-50'}"
  >
    <div class="flex items-center gap-4">
      <div class="flex items-center gap-2">
        <div class="h-3 w-3 rounded-full {isConnected ? 'bg-green-500' : 'bg-red-500'}"></div>
        <span>웹소켓: {isConnected ? "연결됨" : "연결 안됨"}</span>
      </div>
      {#if runId}
        <span class="text-sm text-gray-600">Run ID: {runId}</span>
      {/if}
    </div>
  </div>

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
            <!-- svelte-ignore a11y_consider_explicit_label -->
            <button
              class="text-red-500 hover:text-red-700"
              onclick={(e) => {
                e.stopPropagation();
                removeBlock(block.id);
              }}
            >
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

  <!-- API 제어 버튼 -->
  <div class="mb-6">
    <h2 class="mb-3 text-xl font-semibold">WebSocket API 통신</h2>
    <div class="flex flex-wrap gap-3">
      <!-- WebSocket 연결 -->
      <button
        class="rounded bg-blue-500 px-4 py-2 text-white hover:bg-blue-600 disabled:opacity-50"
        onclick={connectWebSocket}
        disabled={isConnected}
      >
        🔌 웹소켓 연결
      </button>

      <button
        class="rounded bg-red-500 px-4 py-2 text-white hover:bg-red-600 disabled:opacity-50"
        onclick={disconnectWebSocket}
        disabled={!isConnected}
      >
        🔌 웹소켓 해제
      </button>

      <!-- JSON 미리보기 -->
      <button
        class="rounded bg-gray-500 px-4 py-2 text-white hover:bg-gray-600"
        onclick={previewJSON}
      >
        📋 JSON 미리보기
      </button>

      <!-- 블록 전송 및 학습 시작 -->
      <button
        class="rounded bg-green-500 px-4 py-2 text-white hover:bg-green-600 disabled:opacity-50"
        onclick={sendBlocksToServer}
        disabled={!isConnected || isLoading}
      >
        🚀 블록 전송 & 학습 시작
      </button>
    </div>
  </div>

  <!-- API 응답 표시 -->
  <div class="mb-6">
    <h2 class="mb-3 text-xl font-semibold">API 응답</h2>
    <div class="rounded-lg border bg-gray-100 p-4">
      <pre class="text-sm whitespace-pre-wrap">{apiResponse || "응답 대기 중..."}</pre>
    </div>
  </div>

  <!-- 생성된 JSON 미리보기 -->
  <div class="mb-6">
    <h2 class="mb-3 text-xl font-semibold">생성된 JSON 구조</h2>
    <div class="rounded-lg border bg-gray-100 p-4">
      <pre class="overflow-auto text-sm whitespace-pre-wrap">{getJSONPreview()}</pre>
    </div>
  </div>
</div>

