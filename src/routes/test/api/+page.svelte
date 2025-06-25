<!-- +page.svelte - 학습하기 버튼과 모달창 시스템 -->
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

  // 모달 및 학습 관련 상태
  let showModal = false;
  let isTraining = false;
  let modalContent = "";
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

      socket.onopen = function (event) {
        clearTimeout(initTimer);
        modalContent = "✅ 웹소켓 연결 성공\n🚀 블록 데이터 전송 중...";
        
        // 자동으로 블록 데이터 전송
        try {
          const blockData = generateBlockJSON();
          const initPacket = {
            id: "Init",
            code_lang: "keras",
            code: blockData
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
    console.log("메시지 타입:", data.id);

    switch (data.id) {
      case "InitAck":
        runId = data.run_id;
        modalContent = `✅ 학습 초기화 완료\n🆔 Run ID: ${runId}\n⏳ 학습 진행 중...`;
        break;

      case "EndAck":
        console.log("EndAck 상세 데이터:", data);
        console.log("duration:", data.duration);
        console.log("loss 배열:", data.loss);
        console.log("acc 배열:", data.acc);
        console.log("val_loss 배열:", data.val_loss);
        console.log("val_acc 배열:", data.val_acc);

        // 데이터 존재 여부 확인
        const hasLoss = data.loss && Array.isArray(data.loss) && data.loss.length > 0;
        const hasAcc = data.acc && Array.isArray(data.acc) && data.acc.length > 0;
        const hasValLoss = data.val_loss && Array.isArray(data.val_loss) && data.val_loss.length > 0;
        const hasValAcc = data.val_acc && Array.isArray(data.val_acc) && data.val_acc.length > 0;

        console.log("데이터 존재 여부 - loss:", hasLoss, "acc:", hasAcc, "val_loss:", hasValLoss, "val_acc:", hasValAcc);

        // 최종 값 계산
        const finalLoss = hasLoss ? data.loss[data.loss.length - 1] : null;
        const finalAcc = hasAcc ? data.acc[data.acc.length - 1] : null;
        const finalValLoss = hasValLoss ? data.val_loss[data.val_loss.length - 1] : null;
        const finalValAcc = hasValAcc ? data.val_acc[data.val_acc.length - 1] : null;

        console.log("최종 값들 - finalLoss:", finalLoss, "finalAcc:", finalAcc, "finalValLoss:", finalValLoss, "finalValAcc:", finalValAcc);

        // 에포크별 결과 표시
        let epochDetails = "";
        if (hasLoss) {
          const maxLength = Math.max(
            data.loss?.length || 0,
            data.acc?.length || 0,
            data.val_loss?.length || 0,
            data.val_acc?.length || 0
          );

          for (let i = 0; i < maxLength; i++) {
            const epochLoss = data.loss?.[i];
            const epochAcc = data.acc?.[i];
            const epochValLoss = data.val_loss?.[i];
            const epochValAcc = data.val_acc?.[i];

            epochDetails += `에포크 ${i + 1}: `;
            epochDetails += `손실=${epochLoss !== undefined ? epochLoss.toFixed(4) : "N/A"}, `;
            epochDetails += `정확도=${epochAcc !== undefined ? epochAcc.toFixed(4) : "N/A"}, `;
            epochDetails += `검증손실=${epochValLoss !== undefined ? epochValLoss.toFixed(4) : "N/A"}, `;
            epochDetails += `검증정확도=${epochValAcc !== undefined ? epochValAcc.toFixed(4) : "N/A"}\n`;
          }
        } else {
          epochDetails = "에포크 데이터를 찾을 수 없습니다.\n";
        }

        // 원본 데이터 표시 (디버깅용)
        const rawDataDisplay = `\n🔍 원본 데이터:\n${JSON.stringify(data, null, 2)}\n\n`;

        modalContent =
          `🎉 학습 완료!\n\n` +
          `🆔 Run ID: ${runId}\n\n` +
          `⏱️ 총 소요 시간: ${data.duration || "N/A"}ms\n\n` +
          `📊 최종 결과:\n` +
          `최종 손실: ${finalLoss !== null ? finalLoss.toFixed(4) : "N/A"}\n` +
          `최종 정확도: ${finalAcc !== null ? finalAcc.toFixed(4) : "N/A"}\n` +
          `최종 검증 손실: ${finalValLoss !== null ? finalValLoss.toFixed(4) : "N/A"}\n` +
          `최종 검증 정확도: ${finalValAcc !== null ? finalValAcc.toFixed(4) : "N/A"}\n\n` +
          `📈 에포크별 상세 결과:\n${epochDetails}` +
          rawDataDisplay;
        
        isTraining = false;
        break;

      default:
        console.log("알 수 없는 메시지 타입:", data.id);
        modalContent += `\n\n❓ 알 수 없는 메시지: ${data.id}`;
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
              class="text-red-500 hover:text-red-700 text-xl font-bold"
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
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
    <div class="relative max-h-[80vh] w-full max-w-lg overflow-auto rounded-lg bg-white p-6">
      <!-- 모달 헤더 -->
      <div class="mb-4 flex items-center justify-between">
        <h3 class="text-lg font-semibold">학습 진행 상황</h3>
        <button
          class="text-gray-500 hover:text-gray-700 text-2xl font-bold"
          onclick={closeModal}
        >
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
          <div class="h-8 w-8 animate-spin rounded-full border-4 border-blue-500 border-t-transparent"></div>
          <span class="ml-2 text-sm text-gray-600">처리 중...</span>
        </div>
      {/if}
    </div>
  </div>
{/if}
