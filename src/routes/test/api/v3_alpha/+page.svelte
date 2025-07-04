<script lang="ts">
  import { onMount } from "svelte";

  // ============= 타입 정의 =============
  interface Block {
    id: number;
    type: string;
    x: number;
    y: number;
    options: Record<string, string | number | boolean | null | number[]>;
  }

  interface Connection {
    from: number;
    to: number;
  }

  interface TrainingConfig {
    epochs: number;
    batchSize: number;
  }

  interface WebSocketMessage {
    id: string;
    [key: string]: string | number | boolean | null | undefined | string[] | number[];
  }

  interface ProgressData extends WebSocketMessage {
    epoch: number;
    total_epochs: number;
    batches: number[];
    total_batches: number;
    loss: number[];
    acc: number[];
    val_loss: number[];
    val_acc: number[];
  }

  interface EndAckData extends WebSocketMessage {
    run_id: string;
    duration: number;
    loss: number[];
    acc: number[];
    val_loss: number[];
    val_acc: number[];
  }

  // ============= Svelte 5 State (runes) =============
  let blocks = $state<Block[]>([]);
  let connections = $state<Connection[]>([]);
  let selectedBlock = $state<Block | null>(null);
  let blockCounter = $state(0);

  // 드래그 앤 드롭 관련 상태
  let draggedBlockIndex = $state<number | null>(null);
  let dragOverIndex = $state<number | null>(null);

  // 모달 상태
  let showModal = $state(false);
  let isTraining = $state(false);
  let baseModalContent = $state("");
  let currentEpochInfo = $state("");
  let runId = $state<string | null>(null);

  // 학습 설정
  let config = $state<TrainingConfig>({
    epochs: 10,
    batchSize: 128
  });

  // 파생된 상태 - 모달 내용
  let modalContent = $derived(baseModalContent + currentEpochInfo);

  // WebSocket 관련
  let socket: WebSocket | null = null;
  const WS_URL = "wss://api-dev.bit41.net/v1/ws/train";

  // 고정 설정값
  const optimizer = "adam";
  const lossFunction = "sparse_categorical_crossentropy";
  const metrics = "accuracy";

  // ============= 블록 템플릿 =============
  const blockTemplates: Record<
    string,
    {
      title: string;
      options: Record<
        string,
        {
          type: string;
          default: string | number | boolean | null | number[];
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
        pool_size: { type: "text", default: null, label: "풀 크기" }
      }
    },
    flatten: {
      title: "📏 Flatten",
      options: {}
    },
    dropout: {
      title: "🎲 Dropout",
      options: {
        rate: {
          type: "number",
          default: 0.3,
          label: "드롭아웃 비율",
          min: 0.0,
          max: 1.0,
          step: 0.1
        }
      }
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
    Object.entries(template.options).forEach(([key, optionDefinition]) => {
      newBlock.options[key] = optionDefinition.default;
    });

    blocks.push(newBlock);
    reassignBlockIds();
    console.log("블록 추가:", newBlock);
  }

  function removeBlock(id: number) {
    blocks = blocks.filter((b) => b.id !== id);
    connections = connections.filter((c) => c.from !== id && c.to !== id);
    if (selectedBlock?.id === id) selectedBlock = null;
    reassignBlockIds();
  }

  function selectBlock(block: Block) {
    selectedBlock = block;
  }

  // ID 재할당 함수
  function reassignBlockIds() {
    // input 블록과 layer 블록을 분리
    const inputBlocks = blocks.filter((b) => b.type === "input");
    const layerBlocks = blocks.filter((b) => b.type !== "input");

    // input 블록 ID는 0부터 시작
    inputBlocks.forEach((block, index) => {
      block.id = index;
    });

    // layer 블록 ID는 1부터 시작 (순서대로)
    layerBlocks.forEach((block, index) => {
      block.id = index + 1;
    });

    // blocks 배열 재구성 (input 먼저, 그 다음 layer)
    blocks = [...inputBlocks, ...layerBlocks];

    // blockCounter 업데이트
    blockCounter = Math.max(inputBlocks.length + layerBlocks.length - 1, 0);
  }

  // ============= 드래그 앤 드롭 함수 =============
  function handleDragStart(event: DragEvent, index: number) {
    draggedBlockIndex = index;
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/html", "");
    }
  }

  function handleDragOver(event: DragEvent, index: number) {
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = "move";
    }
    dragOverIndex = index;
  }

  function handleDragLeave() {
    dragOverIndex = null;
  }

  function handleDrop(event: DragEvent, dropIndex: number) {
    event.preventDefault();

    if (draggedBlockIndex === null || draggedBlockIndex === dropIndex) {
      draggedBlockIndex = null;
      dragOverIndex = null;
      return;
    }

    // 블록 순서 변경
    const draggedBlock = blocks[draggedBlockIndex];
    const newBlocks = [...blocks];

    // 드래그된 블록 제거
    newBlocks.splice(draggedBlockIndex, 1);

    // 새로운 위치에 삽입
    const adjustedDropIndex = draggedBlockIndex < dropIndex ? dropIndex - 1 : dropIndex;
    newBlocks.splice(adjustedDropIndex, 0, draggedBlock);

    blocks = newBlocks;

    // ID 재할당
    reassignBlockIds();

    // 상태 초기화
    draggedBlockIndex = null;
    dragOverIndex = null;

    console.log("블록 순서 변경 완료");
  }

  function handleDragEnd() {
    draggedBlockIndex = null;
    dragOverIndex = null;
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
        id: parseInt(String(block.options.dataset_id)) || 1
      })),
      layers: layerBlocks.map((block) => {
        const layer = {
          id: block.id,
          type: block.type,
          options: {} as Record<string, string | number | boolean | null | number[]>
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

          // 정수 타입 처리
          if (["filters", "units"].includes(key)) {
            value = parseInt(String(value)) || null;
          }

          // 실수 타입 처리 (dropout rate 등)
          if (["rate"].includes(key)) {
            value = parseFloat(String(value)) || 0.0;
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
        epochs: config.epochs,
        batch_size: config.batchSize
      }
    };

    return codeJson;
  }

  // JSON 미리보기
  function getJSONPreview(): string {
    try {
      const blockData = generateBlockJSON();
      return JSON.stringify(blockData, null, 2);
    } catch (error) {
      return `오류: ${(error as Error).message}`;
    }
  }

  // ============= 학습 시작 함수 =============
  async function startTraining() {
    // 블록 유효성 검사
    try {
      generateBlockJSON();
    } catch (error) {
      alert(`❌ 블록 구성 오류: ${(error as Error).message}`);
      return;
    }

    // 모달 열기 및 상태 초기화
    showModal = true;
    isTraining = true;
    baseModalContent = "🔄 웹소켓 연결 중...";
    currentEpochInfo = "";
    runId = null;

    try {
      // 웹소켓 연결
      socket = new WebSocket(WS_URL);

      // 30초 타임아웃 설정
      const initTimer = setTimeout(() => {
        if (socket && socket.readyState !== WebSocket.CLOSED) {
          baseModalContent = "❌ 30초 내에 연결이 완료되지 않아 종료합니다";
          socket.close();
          isTraining = false;
        }
      }, 30000);

      socket.onopen = function () {
        clearTimeout(initTimer);
        baseModalContent = "✅ 웹소켓 연결 성공\n🚀 블록 데이터 전송 중...";

        try {
          const blockData = generateBlockJSON();
          const initPacket = {
            id: "Init",
            code_lang: "keras",
            project: blockData
          };

          socket!.send(JSON.stringify(initPacket));
          baseModalContent = "✅ 블록 데이터 전송 완료\n⏳ 학습 초기화 대기 중...";
          console.log("전송된 블록 데이터:", blockData);
        } catch (error) {
          baseModalContent = `❌ 블록 전송 오류: ${(error as Error).message}`;
          isTraining = false;
        }
      };

      socket.onmessage = function (event) {
        try {
          const data = JSON.parse(event.data);
          handleWebSocketMessage(data);
        } catch (error) {
          baseModalContent = `❌ 메시지 파싱 오류: ${error}`;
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

        if (!baseModalContent.includes("🎉 학습 완료!")) {
          baseModalContent += `\n\n🔌 웹소켓 연결 종료 - ${closeReason}`;
        }

        console.log("WebSocket 연결 종료:", event);
      };

      socket.onerror = function (error) {
        baseModalContent = "❌ 웹소켓 연결 오류 - 서버 상태를 확인해주세요";
        isTraining = false;
        console.error("WebSocket 오류:", error);
      };
    } catch (error) {
      baseModalContent = `❌ 웹소켓 초기화 오류: ${error}`;
      isTraining = false;
      console.error("WebSocket 초기화 오류:", error);
    }
  }

  // ============= 모달 닫기 함수 =============
  function closeModal() {
    showModal = false;
    isTraining = false;
    baseModalContent = "";
    currentEpochInfo = "";
    runId = null;

    if (socket) {
      socket.close();
      socket = null;
    }
  }

  // ============= 웹소켓 메시지 처리 =============
  function handleWebSocketMessage(data: WebSocketMessage) {
    console.log("WebSocket 메시지 수신:", data);

    switch (data.id) {
      case "InitAck": {
        runId = data.run_id as string;
        baseModalContent = `✅ 학습 초기화 완료\n\n🆔 Run ID: ${runId}\n\n`;
        currentEpochInfo = "⏳ 학습 진행 중...\n";
        break;
      }

      case "ProgressAck": {
        const progressData = data as ProgressData;
        const { epoch, total_epochs, batches, total_batches, loss, acc, val_loss, val_acc } =
          progressData;
        const currentEpoch = epoch;
        const currentBatch = batches?.[currentEpoch - 1] ?? "N/A";

        const currentLoss = loss?.[currentEpoch - 1]?.toFixed(4) ?? "N/A";
        const currentAcc = acc?.[currentEpoch - 1]?.toFixed(4) ?? "N/A";

        let validationEpoch = currentEpoch - 1;
        let validationLoss = "N/A";
        let validationAcc = "N/A";

        for (let i = currentEpoch - 1; i >= 0; i--) {
          if (val_loss?.[i] !== null && val_loss?.[i] !== undefined) {
            validationLoss = val_loss[i].toFixed(4);
            validationAcc = val_acc?.[i]?.toFixed(4) ?? "N/A";
            validationEpoch = i + 1;
            break;
          }
        }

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
        break;
      }

      case "RuntimeErrorAck": {
        baseModalContent = `🚫 학습 오류 발생\n\n🆔 Run ID: ${runId}\n\n📜오류 메시지: ${data.message}`;
        currentEpochInfo = "";
        isTraining = false;
        break;
      }

      case "EndAck": {
        const endData = data as EndAckData;
        const finalLoss = endData.loss[endData.loss.length - 1];
        const finalAcc = endData.acc[endData.acc.length - 1];
        const finalValLoss = endData.val_loss[endData.val_loss.length - 1];
        const finalValAcc = endData.val_acc[endData.val_acc.length - 1];

        // runId는 이미 InitAck에서 저장되어 있으므로 그것을 사용
        // endData.run_id가 있으면 사용하고, 없으면 저장된 runId 사용
        const displayRunId = endData.run_id || runId || "알 수 없음";

        baseModalContent =
          `🎉 학습 완료!\n\n` +
          `🆔 Run ID: ${displayRunId}\n\n` +
          `⏱️ 총 소요 시간: ${endData.duration || "알 수 없음"}ms\n\n`;

        currentEpochInfo =
          `🏆 최종 결과:\n` +
          `  최종 손실: ${finalLoss?.toFixed(4) || "N/A"}\n` +
          `  최종 정확도: ${finalAcc?.toFixed(4) || "N/A"}\n` +
          `  최종 검증 손실: ${finalValLoss?.toFixed(4) || "N/A"}\n` +
          `  최종 검증 정확도: ${finalValAcc?.toFixed(4) || "N/A"}`;

        isTraining = false;
        console.log("학습 완료 - EndAck 데이터:", endData);
        break;
      }

      default: {
        baseModalContent += `\n\n❓ 알 수 없는 메시지: ${data.id}`;
        break;
      }
    }
  }

  // ============= 컴포넌트 마운트 =============
  onMount(() => {
    console.log("컴포넌트 초기화 완료");

    // MNIST에 적합한 예제 블록 추가
    addBlock("input"); // 입력 레이어
    addBlock("flatten"); // 28x28 이미지를 1차원으로 변환
    addBlock("dense"); // 첫 번째 Dense 레이어 (128 뉴런)
    addBlock("dropout"); // 오버피팅 방지 (0.3 비율)

    // 출력 레이어를 위한 Dense 블록 추가 및 설정
    addBlock("dense");

    // 마지막 Dense 레이어를 10개 뉴런 + softmax로 설정 (MNIST 10개 클래스)
    setTimeout(() => {
      const lastDenseBlock = blocks[blocks.length - 1];
      if (lastDenseBlock && lastDenseBlock.type === "dense") {
        lastDenseBlock.options.units = 10;
        lastDenseBlock.options.activation = "softmax";
        reassignBlockIds();
      }
    }, 100);
  });
</script>

<!-- ============= HTML 템플릿 ============= -->

<div class="container mx-auto p-4">
  <h1 class="mb-6 text-3xl font-bold">블록 기반 머신러닝 학습 시스템</h1>

  <!-- 블록 템플릿 -->
  <div class="mb-6">
    <h2 class="mb-3 text-xl font-semibold">블록 템플릿</h2>
    <div class="flex flex-wrap gap-3">
      {#each Object.entries(blockTemplates) as [type, template] (type)}
        <button
          class="group relative transform overflow-hidden rounded-lg bg-gradient-to-r from-blue-500 to-blue-600 px-6 py-3 font-medium text-white shadow-md transition-all duration-200 hover:scale-105 hover:from-blue-600 hover:to-blue-700 hover:shadow-lg"
          onclick={() => addBlock(type)}
        >
          <span class="relative z-10">{template.title}</span>
          <div
            class="absolute inset-0 bg-white opacity-0 transition-opacity duration-200 group-hover:opacity-20"
          ></div>
          <div
            class="absolute -top-1 -right-1 h-3 w-3 scale-0 transform rounded-full bg-yellow-400 opacity-0 transition-all duration-300 group-hover:scale-100 group-hover:opacity-100"
          ></div>
        </button>
      {/each}
    </div>
  </div>

  <!-- 현재 블록 목록 -->
  <div class="mb-6">
    <h2 class="mb-3 text-xl font-semibold">
      현재 블록 ({blocks.length}개)
      <span class="text-sm font-normal text-gray-600">- 드래그하여 순서 변경</span>
    </h2>
    <div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <!-- 블록 목록 -->
      <div class="lg:col-span-2">
        <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
          {#each blocks as block, index (block.id)}
            <!-- svelte-ignore a11y_click_events_have_key_events -->
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <div
              class="cursor-move rounded-lg border p-3 transition-all duration-200 hover:bg-gray-50 {selectedBlock?.id ===
              block.id
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-300'} {dragOverIndex === index && draggedBlockIndex !== index
                ? 'scale-105 transform border-green-500 bg-green-50'
                : ''} {draggedBlockIndex === index ? 'scale-95 transform opacity-50' : ''}"
              draggable="true"
              ondragstart={(e) => handleDragStart(e, index)}
              ondragover={(e) => handleDragOver(e, index)}
              ondragleave={handleDragLeave}
              ondrop={(e) => handleDrop(e, index)}
              ondragend={handleDragEnd}
              onclick={() => selectBlock(block)}
            >
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-2">
                  <span class="text-gray-400">⋮⋮</span>
                  <span class="font-medium">{blockTemplates[block.type]?.title || block.type}</span>
                </div>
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
                ID: {block.id} | Type: {block.type} | 순서: {index + 1}
              </div>
            </div>
          {/each}
        </div>
      </div>

      <!-- 블록 설정 패널 -->
      <div class="lg:col-span-1">
        <div class="sticky top-4 rounded-lg border bg-gray-50 p-4">
          <h3 class="mb-3 font-semibold">블록 설정</h3>
          {#if selectedBlock}
            <div class="space-y-3">
              <div class="mb-2">
                <span class="font-medium"
                  >{blockTemplates[selectedBlock.type]?.title || selectedBlock.type}</span
                >
                <span class="text-sm text-gray-600">(ID: {selectedBlock.id})</span>
              </div>

              {#each Object.entries(blockTemplates[selectedBlock.type]?.options || {}) as [optionKey, optionDef] (optionKey)}
                <div>
                  <aria-label class="mb-1 block text-sm font-medium">{optionDef.label}</aria-label>

                  {#if optionDef.type === "select"}
                    <select
                      bind:value={selectedBlock.options[optionKey]}
                      class="w-full rounded border p-2 text-sm"
                    >
                      {#each optionDef.options || [] as option (option)}
                        <option value={option}>{option}</option>
                      {/each}
                    </select>
                  {:else if optionDef.type === "number"}
                    <input
                      type="number"
                      bind:value={selectedBlock.options[optionKey]}
                      min={optionDef.min}
                      max={optionDef.max}
                      step={optionDef.step || 1}
                      class="w-full rounded border p-2 text-sm"
                    />
                  {:else if optionDef.type === "text"}
                    <input
                      type="text"
                      bind:value={selectedBlock.options[optionKey]}
                      class="w-full rounded border p-2 text-sm"
                    />
                  {/if}
                </div>
              {/each}
            </div>
          {:else}
            <p class="text-sm text-gray-600">블록을 선택하면 설정을 변경할 수 있습니다.</p>
          {/if}
        </div>
      </div>
    </div>
  </div>

  <!-- 간소화된 설정 -->
  <div class="mb-6 rounded-lg border p-4">
    <h2 class="mb-3 text-xl font-semibold">학습 설정</h2>

    <!-- 고정된 설정 간략 표시 -->
    <div class="mb-4 rounded-lg bg-gray-50 p-3">
      <p class="text-sm text-gray-600">
        <span class="font-medium">고정 설정:</span>
        Adam 옵티마이저, Sparse Categorical Crossentropy 손실함수, Accuracy 메트릭
      </p>
    </div>

    <!-- 사용자 설정 가능한 항목만 표시 -->
    <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
      <div>
        <!-- svelte-ignore a11y_label_has_associated_control -->
        <label class="mb-1 block text-sm font-medium">에포크</label>
        <input
          type="number"
          bind:value={config.epochs}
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
          bind:value={config.batchSize}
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
      class="group relative inline-flex transform items-center justify-center rounded-xl bg-gradient-to-r from-green-500 to-emerald-600 px-12 py-4 text-xl font-bold text-white shadow-lg transition-all duration-300 hover:scale-105 hover:from-green-600 hover:to-emerald-700 hover:shadow-xl disabled:transform-none disabled:cursor-not-allowed disabled:opacity-50"
      onclick={startTraining}
      disabled={isTraining}
    >
      <div class="flex items-center gap-3">
        {#if isTraining}
          <div
            class="h-6 w-6 animate-spin rounded-full border-2 border-white border-t-transparent"
          ></div>
          <span>학습 진행 중...</span>
        {:else}
          <svg class="h-6 w-6 group-hover:animate-bounce" fill="currentColor" viewBox="0 0 20 20">
            <path
              fill-rule="evenodd"
              d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z"
              clip-rule="evenodd"
            />
          </svg>
          <span>학습 시작하기</span>
        {/if}
      </div>

      {#if !isTraining}
        <div
          class="absolute inset-0 rounded-xl bg-white opacity-0 transition-opacity duration-300 group-hover:opacity-10"
        ></div>
      {/if}
    </button>
  </div>

  <!-- 생성된 JSON 미리보기 -->
  <div class="mb-6">
    <div class="mb-3 flex items-center gap-2">
      <h2 class="text-xl font-semibold">생성된 JSON 구조</h2>
      <div class="rounded-full bg-blue-100 px-2 py-1 text-xs font-medium text-blue-800">
        실시간 업데이트
      </div>
    </div>
    <div
      class="max-h-96 overflow-y-auto rounded-xl border border-gray-200 bg-gray-900 p-6 shadow-lg"
    >
      <div class="mb-3 flex items-center gap-2">
        <div class="h-3 w-3 rounded-full bg-red-400"></div>
        <div class="h-3 w-3 rounded-full bg-yellow-400"></div>
        <div class="h-3 w-3 rounded-full bg-green-400"></div>
        <span class="ml-2 text-sm text-gray-400">model.json</span>
      </div>
      <pre
        class="overflow-x-auto font-mono text-sm leading-relaxed whitespace-pre-wrap text-green-400">{getJSONPreview()}</pre>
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
