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
  let currentModalView: "progress" | "charts" = "progress";
  let trainingResults: any = null;

  // 차트 관련 변수들
  let accuracyChart: HTMLCanvasElement;
  let lossChart: HTMLCanvasElement;
  let performanceChart: HTMLCanvasElement;
  let chartInstances: any[] = [];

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
    currentModalView = "progress";
    trainingResults = null;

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
    runId = null;
    currentModalView = "progress";
    trainingResults = null;

    // 차트 인스턴스들 정리
    chartInstances.forEach((chart) => chart.destroy());
    chartInstances = [];

    // 웹소켓 연결 해제
    if (socket) {
      socket.close();
      socket = null;
    }
  }

  // ============= 차트 데이터 생성 함수 =============
  function getChartData() {
    if (!trainingResults) return [];

    return trainingResults.loss.map((loss: number, index: number) => ({
      epoch: index + 1,
      loss: parseFloat(loss.toFixed(4)),
      accuracy: parseFloat((trainingResults.acc[index] || 0).toFixed(4)),
      val_loss: parseFloat((trainingResults.val_loss[index] || 0).toFixed(4)),
      val_accuracy: parseFloat((trainingResults.val_acc[index] || 0).toFixed(4))
    }));
  }

  function getPerformanceData() {
    if (!trainingResults) return [];

    const finalLoss = trainingResults.loss[trainingResults.loss.length - 1];
    const finalAcc = trainingResults.acc[trainingResults.acc.length - 1];
    const finalValLoss = trainingResults.val_loss[trainingResults.val_loss.length - 1];
    const finalValAcc = trainingResults.val_acc[trainingResults.val_acc.length - 1];

    return [
      { name: "훈련 정확도", value: parseFloat((finalAcc * 100).toFixed(2)), color: "#3b82f6" },
      { name: "검증 정확도", value: parseFloat((finalValAcc * 100).toFixed(2)), color: "#10b981" },
      { name: "훈련 손실", value: parseFloat(finalLoss.toFixed(4)), color: "#ef4444" },
      { name: "검증 손실", value: parseFloat(finalValLoss.toFixed(4)), color: "#f59e0b" }
    ];
  }

  // ============= Chart.js 차트 생성 함수 =============
  async function createCharts() {
    if (!trainingResults || !accuracyChart || !lossChart || !performanceChart) return;

    // 기존 차트 인스턴스들 제거
    chartInstances.forEach((chart) => chart.destroy());
    chartInstances = [];

    try {
      const ChartModule = await import("chart.js");
      const ChartJS = ChartModule.Chart || ChartModule.defaults;

      // Chart.js 컴포넌트 등록
      ChartJS.register(
        ChartModule.CategoryScale,
        ChartModule.LinearScale,
        ChartModule.PointElement,
        ChartModule.LineElement,
        ChartModule.BarElement,
        ChartModule.Title,
        ChartModule.Tooltip,
        ChartModule.Legend
      );

      const chartData = getChartData();
      const epochs = chartData.map((d: { epoch: any }) => `에포크 ${d.epoch}`);

      // 1. 정확도 차트
      const accuracyChartInstance = new ChartJS(accuracyChart, {
        type: "line",
        data: {
          labels: epochs,
          datasets: [
            {
              label: "훈련 정확도",
              data: chartData.map((d: { accuracy: number }) => d.accuracy * 100),
              borderColor: "#3b82f6",
              backgroundColor: "rgba(59, 130, 246, 0.1)",
              borderWidth: 3,
              fill: true,
              tension: 0.4
            },
            {
              label: "검증 정확도",
              data: chartData.map((d: { val_accuracy: number }) => d.val_accuracy * 100),
              borderColor: "#10b981",
              backgroundColor: "rgba(16, 185, 129, 0.1)",
              borderWidth: 3,
              fill: true,
              tension: 0.4
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            title: {
              display: false
            },
            legend: {
              position: "top"
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              max: 100,
              ticks: {
                callback: function (tickValue: string | number, index: number, ticks: any[]) {
                  return tickValue + "%";
                }
              }
            }
          }
        }
      });

      // 2. 손실 차트
      const lossChartInstance = new ChartJS(lossChart, {
        type: "line",
        data: {
          labels: epochs,
          datasets: [
            {
              label: "훈련 손실",
              data: chartData.map((d: { loss: any }) => d.loss),
              borderColor: "#ef4444",
              backgroundColor: "rgba(239, 68, 68, 0.1)",
              borderWidth: 3,
              fill: true,
              tension: 0.4
            },
            {
              label: "검증 손실",
              data: chartData.map((d: { val_loss: any }) => d.val_loss),
              borderColor: "#f59e0b",
              backgroundColor: "rgba(245, 158, 11, 0.1)",
              borderWidth: 3,
              fill: true,
              tension: 0.4
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            title: {
              display: false
            },
            legend: {
              position: "top"
            }
          },
          scales: {
            y: {
              beginAtZero: true
            }
          }
        }
      });

      // 3. 성과 막대 차트
      const performanceData = getPerformanceData();
      const performanceChartInstance = new ChartJS(performanceChart, {
        type: "bar",
        data: {
          labels: performanceData.map((d) => d.name),
          datasets: [
            {
              label: "값",
              data: performanceData.map((d) => d.value),
              backgroundColor: performanceData.map((d) => d.color),
              borderColor: performanceData.map((d) => d.color),
              borderWidth: 1
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              display: false
            }
          },
          scales: {
            y: {
              beginAtZero: true
            }
          }
        }
      });

      chartInstances = [accuracyChartInstance, lossChartInstance, performanceChartInstance];
    } catch (error) {
      console.error("차트 생성 오류:", error);
    }
  }

  // 차트 뷰로 전환시 차트 생성
  $: if (currentModalView === "charts" && trainingResults) {
    setTimeout(createCharts, 100);
  }

  // ============= 웹소켓 메시지 처리 =============
  function handleWebSocketMessage(data: any) {
    console.log("WebSocket 메시지 수신:", data);

    switch (data.id) {
      case "InitAck":
        runId = data.run_id;
        modalContent = `✅ 학습 초기화 완료\n\n🆔 Run ID: ${runId}\n\n⏳ 학습 진행 중...`;
        break;

      case "ErrorAck":
        modalContent = `❌ 학습 오류 발생!\n\n🆔 Run ID: ${runId || "N/A"}\n\n📜 오류 메시지:\n${data.message || "알 수 없는 오류가 발생했습니다."}`;
        isTraining = false;
        console.error("학습 오류:", data.message);
        break;

      case "EndAck":
        // 학습 결과 데이터 저장
        trainingResults = {
          loss: data.loss,
          acc: data.acc,
          val_loss: data.val_loss,
          val_acc: data.val_acc,
          duration: data.duration
        };

        const finalLoss = data.loss[data.loss.length - 1];
        const finalAcc = data.acc[data.acc.length - 1];
        const finalValLoss = data.val_loss[data.val_loss.length - 1];
        const finalValAcc = data.val_acc[data.val_acc.length - 1];

        // 에포크별 결과 표시
        let epochDetails = "";
        for (let i = 0; i < data.loss.length; i++) {
          epochDetails += `에포크 ${i + 1}: 손실=${data.loss[i]?.toFixed(4) || "N/A"}, 정확도=${data.acc[i]?.toFixed(4) || "N/A"}, 검증손실=${data.val_loss[i]?.toFixed(4) || "N/A"}, 검증정확도=${data.val_acc[i]?.toFixed(4) || "N/A"}\n`;
        }

        modalContent =
          `🎉 학습 완료!\n\n` +
          `🆔 Run ID: ${runId}\n\n` +
          `⏱️ 총 소요 시간: ${data.duration}ms\n\n` +
          `📊 최종 결과:\n` +
          `최종 손실: ${finalLoss?.toFixed(4) || "N/A"}\n` +
          `최종 정확도: ${finalAcc?.toFixed(4) || "N/A"}\n` +
          `최종 검증 손실: ${finalValLoss?.toFixed(4) || "N/A"}\n` +
          `최종 검증 정확도: ${finalValAcc?.toFixed(4) || "N/A"}\n\n` +
          `📈 에포크별 상세 결과:\n${epochDetails}`;

        isTraining = false;
        break;

      default:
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
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-sm">
    <div
      class="relative mx-4 max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
    >
      <!-- 모달 헤더 -->
      <div
        class="flex items-center justify-between border-b border-gray-100 bg-gradient-to-r from-blue-50 to-indigo-50 p-6"
      >
        <div class="flex items-center space-x-3">
          <div class="h-3 w-3 animate-pulse rounded-full bg-blue-500"></div>
          <h3 class="text-xl font-semibold text-gray-800">
            {currentModalView === "progress" ? "학습 진행 상황" : "학습 결과 시각화"}
          </h3>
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
      <div class="max-h-[60vh] overflow-auto p-6">
        {#if currentModalView === "progress"}
          <!-- 진행 상황 뷰 -->
          <div
            class="rounded-xl border border-gray-200 bg-gradient-to-br from-gray-50 to-gray-100 p-6"
          >
            <pre
              class="text-sm leading-relaxed whitespace-pre-wrap text-gray-700">{modalContent}</pre>
          </div>
        {:else}
          <!-- 차트 뷰 -->
          <div class="space-y-8">
            <!-- 1. 손실/정확도 변화 Line 차트 -->
            <div class="rounded-xl border border-gray-200 bg-white p-6">
              <h4 class="mb-4 text-lg font-semibold text-gray-800">📈 에포크별 성능 변화</h4>
              <div class="h-64">
                <canvas bind:this={accuracyChart} class="h-full w-full"></canvas>
              </div>
            </div>

            <!-- 2. 손실 함수 Line 차트 -->
            <div class="rounded-xl border border-gray-200 bg-white p-6">
              <h4 class="mb-4 text-lg font-semibold text-gray-800">📉 손실 함수 변화</h4>
              <div class="h-64">
                <canvas bind:this={lossChart} class="h-full w-full"></canvas>
              </div>
            </div>

            <!-- 3. 최종 성과 Bar 차트 -->
            <div class="rounded-xl border border-gray-200 bg-white p-6">
              <h4 class="mb-4 text-lg font-semibold text-gray-800">🎯 최종 성과 지표</h4>
              <div class="h-64">
                <canvas bind:this={performanceChart} class="h-full w-full"></canvas>
              </div>
            </div>

            <!-- 4. 성과 카드들 -->
            <div class="grid grid-cols-2 gap-4">
              {#if trainingResults}
                <div
                  class="rounded-xl border border-blue-200 bg-gradient-to-br from-blue-50 to-blue-100 p-6"
                >
                  <div class="flex items-center justify-between">
                    <div>
                      <p class="text-sm font-medium text-blue-600">최종 훈련 정확도</p>
                      <p class="text-2xl font-bold text-blue-900">
                        {(trainingResults.acc[trainingResults.acc.length - 1] * 100).toFixed(2)}%
                      </p>
                    </div>
                    <div
                      class="flex h-12 w-12 items-center justify-center rounded-full bg-blue-500"
                    >
                      <svg
                        class="h-6 w-6 text-white"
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
                  class="rounded-xl border border-green-200 bg-gradient-to-br from-green-50 to-green-100 p-6"
                >
                  <div class="flex items-center justify-between">
                    <div>
                      <p class="text-sm font-medium text-green-600">최종 검증 정확도</p>
                      <p class="text-2xl font-bold text-green-900">
                        {(
                          trainingResults.val_acc[trainingResults.val_acc.length - 1] * 100
                        ).toFixed(2)}%
                      </p>
                    </div>
                    <div
                      class="flex h-12 w-12 items-center justify-center rounded-full bg-green-500"
                    >
                      <svg
                        class="h-6 w-6 text-white"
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
                  class="rounded-xl border border-red-200 bg-gradient-to-br from-red-50 to-red-100 p-6"
                >
                  <div class="flex items-center justify-between">
                    <div>
                      <p class="text-sm font-medium text-red-600">최종 훈련 손실</p>
                      <p class="text-2xl font-bold text-red-900">
                        {trainingResults.loss[trainingResults.loss.length - 1].toFixed(4)}
                      </p>
                    </div>
                    <div class="flex h-12 w-12 items-center justify-center rounded-full bg-red-500">
                      <svg
                        class="h-6 w-6 text-white"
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
                  class="rounded-xl border border-amber-200 bg-gradient-to-br from-amber-50 to-amber-100 p-6"
                >
                  <div class="flex items-center justify-between">
                    <div>
                      <p class="text-sm font-medium text-amber-600">학습 시간</p>
                      <p class="text-2xl font-bold text-amber-900">
                        {(trainingResults.duration / 1000).toFixed(2)}초
                      </p>
                    </div>
                    <div
                      class="flex h-12 w-12 items-center justify-center rounded-full bg-amber-500"
                    >
                      <svg
                        class="h-6 w-6 text-white"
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
              {/if}
            </div>

            <!-- 5. 에포크별 상세 테이블 -->
            <div class="rounded-xl border border-gray-200 bg-white p-6">
              <h4 class="mb-4 text-lg font-semibold text-gray-800">📊 에포크별 상세 결과</h4>
              <div class="overflow-x-auto">
                <table class="w-full text-sm">
                  <thead>
                    <tr class="border-b border-gray-200">
                      <th class="px-3 py-2 text-left font-medium text-gray-900">에포크</th>
                      <th class="px-3 py-2 text-left font-medium text-gray-900">훈련 손실</th>
                      <th class="px-3 py-2 text-left font-medium text-gray-900">훈련 정확도</th>
                      <th class="px-3 py-2 text-left font-medium text-gray-900">검증 손실</th>
                      <th class="px-3 py-2 text-left font-medium text-gray-900">검증 정확도</th>
                    </tr>
                  </thead>
                  <tbody>
                    {#if trainingResults}
                      {#each trainingResults.loss as loss, i}
                        <tr class="border-b border-gray-100 hover:bg-gray-50">
                          <td class="px-3 py-2 font-medium">{i + 1}</td>
                          <td class="px-3 py-2">{loss.toFixed(4)}</td>
                          <td class="px-3 py-2">{(trainingResults.acc[i] * 100).toFixed(2)}%</td>
                          <td class="px-3 py-2">{trainingResults.val_loss[i].toFixed(4)}</td>
                          <td class="px-3 py-2">{(trainingResults.val_acc[i] * 100).toFixed(2)}%</td
                          >
                        </tr>
                      {/each}
                    {/if}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        {/if}
      </div>

      <!-- 하단 버튼 영역 -->
      <div class="border-t border-gray-100 bg-gray-50/50 px-6 pb-6">
        {#if isTraining}
          <!-- 로딩 중 -->
          <div class="flex items-center justify-center space-x-3 p-4">
            <div class="relative">
              <div
                class="h-6 w-6 animate-spin rounded-full border-2 border-blue-200 border-t-blue-500"
              ></div>
              <div
                class="absolute inset-0 h-6 w-6 animate-ping rounded-full border border-blue-300 opacity-20"
              ></div>
            </div>
            <span class="text-sm font-medium text-blue-700">처리 중...</span>
          </div>
        {:else if trainingResults}
          <!-- 학습 완료 후 네비게이션 -->
          <div class="flex items-center justify-between">
            <button
              class="flex items-center space-x-2 rounded-lg bg-gray-200 px-4 py-2 transition-colors duration-200 hover:bg-gray-300 {currentModalView ===
              'progress'
                ? 'cursor-not-allowed opacity-50'
                : ''}"
              onclick={() => (currentModalView = "progress")}
              disabled={currentModalView === "progress"}
            >
              <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M15 19l-7-7 7-7"
                ></path>
              </svg>
              <span>이전</span>
            </button>

            <div class="flex items-center space-x-2">
              <div
                class="h-2 w-2 rounded-full {currentModalView === 'progress'
                  ? 'bg-blue-500'
                  : 'bg-gray-300'}"
              ></div>
              <div
                class="h-2 w-2 rounded-full {currentModalView === 'charts'
                  ? 'bg-blue-500'
                  : 'bg-gray-300'}"
              ></div>
            </div>

            <button
              class="flex items-center space-x-2 rounded-lg bg-blue-500 px-4 py-2 text-white transition-colors duration-200 hover:bg-blue-600 {currentModalView ===
              'charts'
                ? 'cursor-not-allowed opacity-50'
                : ''}"
              onclick={() => (currentModalView = "charts")}
              disabled={currentModalView === "charts"}
            >
              <span>다음</span>
              <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M9 5l7 7-7 7"
                ></path>
              </svg>
            </button>
          </div>
        {:else}
          <!-- 기본 확인 버튼 -->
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
