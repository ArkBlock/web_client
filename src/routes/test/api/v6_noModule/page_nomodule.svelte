<!-- +page.svelte - 네트워크 통신 & 학습 결과값 출력
0626_백업용 기본 코드+ ( 텍스트로 실시간 학습 결과 값 출력 )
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

  // 현재 학습 진행 상황만 저장하는 변수들
  let baseModalContent = ""; // 기본 정보 (Run ID, 상태 등)
  let currentEpochInfo = ""; // 현재 에포크 진행 정보

  // 기본 설정값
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
    modalContent = "🔄 웹소켓 연결 중...";
    runId = null;

    try {
      // 웹소켓 연결
      socket = new WebSocket(WS_URL);

      // 30초 타임아웃 설정
      const initTimer = setTimeout(() => {
        if (socket && socket.readyState !== WebSocket.CLOSED) {
          modalContent = "❌ 30초 내에 연결이 완료되지 않아 종료합니다";
          socket.close();
          isTraining = false;
        }
      }, 30000);

      socket.onopen = function () {
        clearTimeout(initTimer);
        modalContent = "✅ 웹소켓 연결 성공\n🚀 블록 데이터 전송 중...";

        // 자동으로 블록 데이터 전송
        try {
          const blockData = generateBlockJSON();
          const initPacket = {
            id: "Init",
            code_lang: "keras",
            project: blockData
          };

          socket!.send(JSON.stringify(initPacket));
          modalContent = "✅ 블록 데이터 전송 완료\n⏳ 학습 초기화 대기 중...";
          console.log("전송된 블록 데이터:", blockData);
        } catch (error) {
          modalContent = `❌ 블록 전송 오류: ${(error as Error).message}`;
          isTraining = false;
        }
      };

      socket.onmessage = function (event) {
        try {
          const data = JSON.parse(event.data);
          handleWebSocketMessage(data);
        } catch (error) {
          modalContent = `❌ 메시지 파싱 오류: ${error}`;
          console.error("Message parsing error:", error);
        }
      };

      socket.onclose = function (event) {
        clearTimeout(initTimer);
        isTraining = false;

        let closeReason = "";
        if (event.code === 1000) {
          closeReason = "정상 종료";
        } else if (event.code === 1006) {
          closeReason = "비정상 종료 (서버 연결 실패)";
        } else {
          closeReason = `종료 코드: ${event.code}`;
        }

        // 학습 완료가 아닌 경우에만 오류 메시지 표시
        if (!modalContent.includes("🎉 학습 완료!")) {
          modalContent += `\n\n🔌 웹소켓 연결 종료 - ${closeReason}`;
        }

        console.log("WebSocket 연결 종료:", event);
      };

      socket.onerror = function (error) {
        modalContent = "❌ 웹소켓 연결 오류 - 서버 상태를 확인해주세요";
        isTraining = false;
        console.error("WebSocket 오류:", error);
      };
    } catch (error) {
      modalContent = `❌ 웹소켓 초기화 오류: ${error}`;
      isTraining = false;
      console.error("WebSocket 초기화 오류:", error);
    }
  }

  // ============= 모달 닫기 함수 =============
  function closeModal() {
    showModal = false;
    isTraining = false;
    modalContent = "";
    baseModalContent = ""; // **************************
    currentEpochInfo = ""; // **************************
    runId = null;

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
        baseModalContent = `✅ 학습 초기화 완료\n\n🆔 Run ID: ${runId}\n\n`;
        currentEpochInfo = "⏳ 학습 진행 중...\n";
        updateModalContent();
        break;

      case "ProgressAck":
        const { epoch, total_epochs, batches, total_batches, loss, acc, val_loss, val_acc } = data;
        const currentEpoch = epoch;
        const currentBatch = batches?.[currentEpoch - 1] ?? "N/A";

        // 현재 에포크의 훈련 결과
        const currentLoss = loss?.[currentEpoch - 1]?.toFixed(4) ?? "N/A";
        const currentAcc = acc?.[currentEpoch - 1]?.toFixed(4) ?? "N/A";

        // 검증 결과는 완료된 에포크에서 가져오기 (현재 에포크가 null이면 이전 에포크에서)
        let validationEpoch = currentEpoch - 1;
        let validationLoss = "N/A";
        let validationAcc = "N/A";

        // 완료된 에포크 중에서 검증 값이 있는 마지막 에포크를 찾기
        for (let i = currentEpoch - 1; i >= 0; i--) {
          if (val_loss?.[i] !== null && val_loss?.[i] !== undefined) {
            validationLoss = val_loss[i].toFixed(4);
            validationAcc = val_acc?.[i]?.toFixed(4) ?? "N/A";
            validationEpoch = i + 1;
            break;
          }
        }

        // 현재 에포크 정보만 업데이트 (이전 에포크 결과는 표시하지 않음)
        currentEpochInfo =
          `📊 학습 진행 상황:\n` +
          `에포크: ${currentEpoch}/${total_epochs}\n` +
          `배치: ${currentBatch}/${total_batches}\n\n` +
          `📈 현재 에포크 결과:\n` +
          `  손실: ${currentLoss}\n` +
          `  정확도: ${currentAcc}\n\n` +
          `📊 검증 결과 (에포크 ${validationEpoch}):\n` +
          `  검증 손실: ${validationLoss}\n` +
          `  검증 정확도: ${validationAcc}`;

        updateModalContent();
        break;

      case "ErrorAck":
        baseModalContent = `🚫 학습 오류 발생\n\n🆔 Run ID: ${runId}\n\n📜오류 메시지: ${data.message}`;
        currentEpochInfo = "";
        updateModalContent();
        isTraining = false;
        break;

      case "EndAck":
        const finalLoss = data.loss[data.loss.length - 1];
        const finalAcc = data.acc[data.acc.length - 1];
        const finalValLoss = data.val_loss[data.val_loss.length - 1];
        const finalValAcc = data.val_acc[data.val_acc.length - 1];

        baseModalContent =
          `🎉 학습 완료!\n\n` +
          `🆔 Run ID: ${runId}\n\n` +
          `⏱️ 총 소요 시간: ${data.duration}ms\n\n`;

        currentEpochInfo =
          `🏆 최종 결과:\n` +
          `  최종 손실: ${finalLoss?.toFixed(4) || "N/A"}\n` +
          `  최종 정확도: ${finalAcc?.toFixed(4) || "N/A"}\n` +
          `  최종 검증 손실: ${finalValLoss?.toFixed(4) || "N/A"}\n` +
          `  최종 검증 정확도: ${finalValAcc?.toFixed(4) || "N/A"}`;

        updateModalContent();
        isTraining = false;
        break;

      default:
        baseModalContent += `\n\n❓ 알 수 없는 메시지: ${data.id}`;
        updateModalContent();
    }
  }

  // ============= 모달 내용 업데이트 함수 =============
  function updateModalContent() {
    modalContent = baseModalContent + currentEpochInfo;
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

<!-- 모달창 -->
{#if showModal}
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-white/15 backdrop-blur-sm">
    <div class="relative max-h-[80vh] w-full max-w-lg overflow-auto rounded-lg bg-white p-6">
      <!-- 모달 헤더 -->
      <div class="mb-4 flex items-center justify-between">
        <h3 class="text-lg font-semibold">학습 진행 상황</h3>
        <button class="text-2xl font-bold text-gray-500 hover:text-gray-700" onclick={closeModal}>
          ×
        </button>
      </div>

      <!-- 모달 내용 -->
      <div class="rounded-lg border bg-gray-50 p-4">
        <pre class="text-sm whitespace-pre-wrap">{modalContent}</pre>
      </div>

      <!-- 로딩 인디케이터 -->
      {#if isTraining}
        <div class="mt-4 flex items-center justify-center">
          <div
            class="h-8 w-8 animate-spin rounded-full border-4 border-blue-500 border-t-transparent"
          ></div>
          <span class="ml-2 text-sm text-gray-600">처리 중...</span>
        </div>
      {/if}
    </div>
  </div>
{/if}
