<script>
  // @ts-nocheck
  /* eslint-disable */
  import { onMount } from "svelte";
  import { X } from "@lucide/svelte";
  import Chart from "chart.js/auto";
  import { createEventDispatcher } from "svelte";
  import ConfirmationModal from "$lib/components/modals/ConfirmationModal.svelte";
  import * as Tabs from "$lib/components/ui/tabs/index.js";
  import { mode } from "mode-watcher";

  export let open = false;
  export let liveData = null;
  export let handleClose = null;
  export let projectName = null;

  /**
   * @typedef {object} LiveData
   * @property {string} status
   * @property {string} message
   * @property {number[]} epochs
   * @property {(number | null)[]} loss
   * @property {(number | null)[]} acc
   * @property {(number | null)[]} val_loss
   * @property {(number | null)[]} val_acc
   * @property {(number | null)[]} epoch_time
   * @property {number | null} total_time
   * @property {boolean} isComplete
   * @property {number} total_epochs
   */

  // 마지막 학습 결과를 캐싱해서 학습이 끝난 후에도 표가 사라지지 않게
  let lastLiveData = null;

  const dispatch = createEventDispatcher();

  let lossCanvas;
  let accCanvas;
  let lossChart;
  let accChart;

  onMount(() => {
    initializeCharts();

    return () => {
      if (lossChart) lossChart.destroy();
      if (accChart) accChart.destroy();
    };
  });

  $: if (liveData) {
    updateChartsAndTable(liveData);

    lastLiveData = liveData;
  }

  // 모달이 열릴 때 차트 초기화 (한 번만)
  $: if (open && liveData && !lossChart && !accChart) {
    setTimeout(() => {
      initializeCharts();
      updateChartsAndTable(liveData);
    }, 200);
  }

  function initializeCharts() {
    // 기존 차트가 있으면 먼저 제거
    if (lossChart) {
      lossChart.destroy();
      lossChart = null;
    }
    if (accChart) {
      accChart.destroy();
      accChart = null;
    }

    const borderColor = mode.current === "light" ? "#444" : "#ddd";

    const lossCtx = lossCanvas?.getContext("2d");
    if (lossCtx) {
      lossChart = new Chart(lossCtx, {
        type: "line",
        data: {
          labels: [],
          datasets: [
            {
              label: "학습 손실",
              data: [],
              borderColor: "rgba(231, 76, 60, 1)",
              backgroundColor: "rgba(231, 76, 60, 0.5)",
              fill: false,
              yAxisID: "y"
            },
            {
              label: "검증 손실",
              data: [],
              borderColor: "rgba(241, 196, 15, 1)",
              backgroundColor: "rgba(241, 196, 15, 0.5)",
              fill: false,
              yAxisID: "y",
              borderDash: [3, 3]
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: false,
          scales: {
            x: {
              title: {
                display: true,
                text: "에포크",
                color: borderColor
              },
              ticks: {
                display: true,
                autoSkip: false,
                color: borderColor
              },
              grid: {
                display: false
              },
              border: {
                color: borderColor
              }
            },
            y: {
              min: 0,
              title: { display: true, text: "손실 (Loss)", color: borderColor },
              ticks: { color: borderColor },
              grid: {
                display: false
              },
              border: {
                color: borderColor
              }
            }
          },
          spanGaps: true,
          plugins: {
            legend: { position: "top", labels: { color: borderColor } },
            title: { display: true, text: "손실 그래프", color: borderColor }
          }
        }
      });
    }

    const accCtx = accCanvas?.getContext("2d");
    if (accCtx) {
      accChart = new Chart(accCtx, {
        type: "line",
        data: {
          labels: [],
          datasets: [
            {
              label: "학습 정확도",
              data: [],
              borderColor: "rgba(52, 152, 219, 1)",
              backgroundColor: "rgba(52, 152, 219, 0.5)",
              fill: false,
              yAxisID: "y"
            },
            {
              label: "검증 정확도",
              data: [],
              borderColor: "rgba(46, 204, 113, 1)",
              backgroundColor: "rgba(46, 204, 113, 0.5)",
              fill: false,
              yAxisID: "y",
              borderDash: [3, 3]
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: false,
          scales: {
            x: {
              title: {
                display: true,
                text: "에포크",
                color: borderColor
              },
              ticks: {
                display: true,
                autoSkip: false,
                color: borderColor
              },
              grid: {
                display: false
              },
              border: {
                color: borderColor
              }
            },
            y: {
              min: 0,
              title: { display: true, text: "정확도 (Accuracy)", color: borderColor },
              ticks: { color: borderColor },
              grid: {
                display: false
              },
              border: {
                color: borderColor
              }
            }
          },
          spanGaps: true,
          plugins: {
            legend: { position: "top", labels: { color: borderColor } },
            title: { display: true, text: "정확도 그래프", color: borderColor }
          }
        }
      });
    }
  }

  function updateChartsAndTable(data) {
    // 차트가 없으면 초기화 (한 번만)
    if ((!lossChart || !accChart) && lossCanvas && accCanvas) {
      initializeCharts();
    }

    if (lossChart) {
      if (lossChart.data.labels.length < 1 && data.total_epochs_batches > 0) {
        lossChart.data.labels = Array(data.total_epochs_batches)
          .fill("")
          .map((v, i) =>
            i % data.total_batches === 0 || i === data.total_epochs_batches - 1
              ? `${Math.ceil(i / data.total_batches)}`
              : v
          );
      }

      lossChart.data.datasets[0].data = data.loss;
      lossChart.data.datasets[1].data = data.val_loss;

      lossChart.update("none");
    }

    if (accChart) {
      if (accChart.data.labels.length < 1 && data.total_epochs_batches > 0) {
        accChart.data.labels = Array(data.total_epochs_batches)
          .fill("")
          .map((v, i) =>
            i % data.total_batches === 0 || i === data.total_epochs_batches - 1
              ? `${Math.ceil(i / data.total_batches)}`
              : v
          );
      }

      accChart.data.datasets[0].data = data.acc;
      accChart.data.datasets[1].data = data.val_acc;

      accChart.update("none");
    }
  }

  // 총 학습 시간 표시 함수 (분, 초 단위)
  function getTotalTimeSeconds(totalSec) {
    if (typeof totalSec !== "number" || isNaN(totalSec)) return "N/A";

    // 이미 초 단위인지 확인 (1000보다 작으면 초 단위로 간주)
    let seconds = totalSec;
    if (totalSec >= 1000) {
      seconds = totalSec / 1000;
    }

    let minutes = Math.floor(seconds / 60);
    let remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}분 ${remainingSeconds}초`;
  }

  // 에포크별 소요시간 표시 함수 (초 단위)
  function formatDuration(seconds) {
    if (seconds == null) return "N/A";
    let secRaw = seconds / 1000;
    return `${secRaw}초`;
  }

  function getProgressPercent(liveData) {
    if (!liveData || !liveData.epochs || !liveData.total_epochs || liveData.total_epochs === 0)
      return 0;
    let percent = (liveData.epochs.length / liveData.total_epochs) * 100;
    if (percent > 100) percent = 100;
    if (percent < 0) percent = 0;
    return percent;
  }
</script>

<div class="modal-content bg-muted" role="presentation" on:click|stopPropagation>
  <div class="modal-header">
    <div class="header-title-container">
      <h2>{projectName === "임시 저장" ? "학습 결과" : projectName}</h2>
      {#if liveData?.isOptimized}
        <span class="optimized-badge">최적화된 프로젝트</span>
      {/if}
    </div>
    <button class="close-button" on:click={handleClose}><X /></button>
  </div>
  <div class="modal-body">
    {#if lastLiveData}
      <div class="status-header">
        <div class="status-indicator {lastLiveData.status}"></div>
        <p>{lastLiveData.message}</p>
        <div class="progress-bar-container">
          <div class="progress-bar" style="width: {getProgressPercent(lastLiveData)}%;"></div>
        </div>
      </div>
      {#if lastLiveData.status === "complete"}
        <div class="summary">
          <p>
            <strong>총 학습 시간:</strong>
            {getTotalTimeSeconds(lastLiveData.total_time)}
          </p>
          <p>
            <strong>최종 학습 정확도:</strong>
            {lastLiveData.acc &&
            lastLiveData.acc.length > 0 &&
            lastLiveData.acc[lastLiveData.acc.length - 1] !== null
              ? lastLiveData.acc[lastLiveData.acc.length - 1]?.toFixed(4)
              : "N/A"}
          </p>
          <p>
            <strong>최종 검증 정확도:</strong>
            {lastLiveData.val_acc &&
            lastLiveData.val_acc.length > 0 &&
            lastLiveData.val_acc[lastLiveData.val_acc.length - 1] !== null
              ? lastLiveData.val_acc[lastLiveData.val_acc.length - 1]?.toFixed(4)
              : "N/A"}
          </p>
        </div>
      {/if}
    {/if}

    <div class="charts-container">
      <div class="chart-wrapper">
        <canvas bind:this={lossCanvas}></canvas>
      </div>
      <div class="chart-wrapper">
        <canvas bind:this={accCanvas}></canvas>
      </div>
    </div>

    <div class="detailed-summary-box">
      <p>학습률: {lastLiveData.optimizer.learningRate}</p>
      <p>옵티마이저 함수: {lastLiveData.optimizer.type}</p>
      <p>손실 함수: {lastLiveData.trainingLoss}</p>
      <p>배치 크기: {lastLiveData.trainingBatchSize}</p>

      <!-- TODO: 나중에 서버 정보 추가되면 주석 해제 -->
      <!-- {#if lastLiveData?.detailed_summary}
        <p>{lastLiveData?.detailed_summary}</p>
      {:else}
        <p class="text-foreground/70">추가 정보 불러오는 중...</p>
      {/if} -->
    </div>
  </div>
</div>

<style>
  .modal-content {
    width: min(98vw, 1200px);
    max-width: 1200px;
    min-width: 320px;
    height: min(95vh, 1100px);
    min-height: 320px;
    border-radius: 12px;
    box-shadow: 0 5px 20px rgba(0, 0, 0, 0.3);
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  .modal-header {
    padding: 16px 24px;
    border-bottom: 1px solid var(--border);
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-shrink: 0;
  }
  .header-title-container {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .modal-header h2 {
    margin: 0;
    font-size: 1.5rem;
  }
  .optimized-badge {
    font-size: 0.75rem;
    font-weight: 500;
    padding: 4px 12px;
    border-radius: 12px;
    background-color: #10b981;
    color: white;
    white-space: nowrap;
  }
  .close-button {
    background: none;
    border: none;
    cursor: pointer;
    padding: 4px;
    line-height: 1;
  }
  .modal-body {
    flex-grow: 1;
    padding: 24px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 20px;
    min-width: 0;
    min-height: 0;
  }
  .status-header {
    padding: 12px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    gap: 12px;
    flex-shrink: 0;
  }
  .status-indicator {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    flex-shrink: 0;
  }
  .status-indicator.connecting {
    background-color: var(--primary);
  }
  .status-indicator.training {
    background-color: #f1c40f;
    animation: pulse 1.5s infinite;
  }
  .status-indicator.complete {
    background-color: #2ecc71;
  }
  .status-indicator.error {
    background-color: #e74c3c;
  }
  @keyframes pulse {
    0% {
      box-shadow: 0 0 0 0 rgba(241, 196, 15, 0.7);
    }
    70% {
      box-shadow: 0 0 0 10px rgba(241, 196, 15, 0);
    }
    100% {
      box-shadow: 0 0 0 0 rgba(241, 196, 15, 0);
    }
  }
  .progress-bar-container {
    flex-grow: 1;
    height: 8px;
    background-color: var(--input);
    border-radius: 4px;
    overflow: hidden;
  }
  .progress-bar {
    height: 100%;
    background-color: #2ecc71;
    border-radius: 4px;
    transition: width 0.3s cubic-bezier(0.4, 1, 0.4, 1);
  }
  .summary {
    padding: 16px;
    border: 1px solid var(--border);
    border-radius: 8px;
    display: flex;
    gap: 24px;
    flex-shrink: 0;
  }
  .charts-container {
    display: flex;
    flex-direction: column;
    gap: 24px;
    min-width: 0;
  }
  .chart-wrapper {
    width: 100%;
    min-width: 0;
    min-height: 260px;
    max-width: 100%;
    position: relative;
    overflow-x: auto;
  }
  @media (max-width: 900px) {
    .modal-content {
      width: 98vw;
      max-width: 98vw;
      height: 98vh;
      max-height: 98vh;
      min-width: 0;
      min-height: 0;
    }
    .modal-body {
      padding: 12px;
      gap: 10px;
    }
    .charts-container {
      flex-direction: column;
      gap: 16px;
    }
    .chart-wrapper {
      min-height: 180px;
      min-width: 0;
      width: 100%;
    }
    .summary {
      gap: 10px;
      padding: 8px;
      font-size: 0.95rem;
    }
    .modal-header {
      padding: 10px 12px;
    }
    .modal-header h2 {
      font-size: 1.1rem;
    }
  }
  @media (max-width: 600px) {
    .modal-content {
      width: 100vw;
      max-width: 100vw;
      height: 100vh;
      max-height: 100vh;
      border-radius: 0;
    }
    .modal-body {
      padding: 4px;
      gap: 6px;
    }
    .charts-container {
      gap: 8px;
      flex-direction: column;
    }
    .chart-wrapper {
      min-height: 120px;
      width: 100%;
    }
    .summary {
      gap: 4px;
      padding: 4px;
      font-size: 0.85rem;
    }
    .modal-header {
      padding: 6px 6px;
    }
    .modal-header h2 {
      font-size: 1rem;
    }
  }
  .detailed-summary-box {
    padding: 8px;
    margin: 10px;
    border: 3px solid var(--border);
    border-radius: 8px;
    display: flex;
    flex-direction: column;
    /* min-height: 700px; */
    font-size: 1.3rem;
  }
</style>
