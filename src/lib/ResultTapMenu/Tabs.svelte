<script>
  // @ts-nocheck
  /* eslint-disable */
  import { onMount } from "svelte";
  import Chart from "chart.js/auto";
  import { X } from "@lucide/svelte";
  import { createEventDispatcher } from "svelte";
  import ConfirmationModal from "$lib/components/modals/ConfirmationModal.svelte";
  import * as Tabs from "$lib/components/ui/tabs/index.js";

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

  export let open = false;
  export let liveData = null;

  // 마지막 학습 결과를 캐싱해서 학습이 끝난 후에도 표가 사라지지 않게
  let lastLiveData = null;

  const dispatch = createEventDispatcher();

  let lossCanvas;
  let accCanvas;
  let lossChart;
  let accChart;
  let tableData = [];
  let showConfirm = false;

  onMount(() => {
    initializeCharts();

    return () => {
      if (lossChart) lossChart.destroy();
      if (accChart) accChart.destroy();
    };
  });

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
              backgroundColor: "rgba(231, 76, 60, 0.2)",
              fill: false,
              yAxisID: "y",
              borderDash: [5, 5]
            },
            {
              label: "검증 손실",
              data: [],
              borderColor: "rgba(241, 196, 15, 1)",
              backgroundColor: "rgba(241, 196, 15, 0.2)",
              fill: false,
              yAxisID: "y"
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: false,
          scales: {
            x: { title: { display: true, text: "에포크" } },
            y: { min: 0, title: { display: true, text: "손실(Loss)" } }
          },
          plugins: {
            legend: { position: "top" },
            title: { display: true, text: "손실 그래프" }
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
              backgroundColor: "rgba(52, 152, 219, 0.2)",
              fill: false,
              yAxisID: "y",
              borderDash: [5, 5]
            },
            {
              label: "검증 정확도",
              data: [],
              borderColor: "rgba(46, 204, 113, 1)",
              backgroundColor: "rgba(46, 204, 113, 0.2)",
              fill: false,
              yAxisID: "y"
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: false,
          scales: {
            x: { title: { display: true, text: "에포크" } },
            y: { min: 0, max: 1, title: { display: true, text: "정확도(Accuracy)" } }
          },
          plugins: {
            legend: { position: "top" },
            title: { display: true, text: "정확도 그래프" }
          }
        }
      });
    }
  }

  $: if (liveData) {
    // 모달이 열린 후 차트 초기화를 위해 약간의 지연
    setTimeout(() => {
      updateChartsAndTable(liveData);
    }, 100);
    lastLiveData = liveData;
  }

  // 모달이 열릴 때 차트 초기화 (한 번만)
  $: if (open && liveData && !lossChart && !accChart) {
    setTimeout(() => {
      initializeCharts();
      updateChartsAndTable(liveData);
    }, 200);
  }

  function updateChartsAndTable(data) {
    const epochs = data.epochs || [];
    const epoch_times = data.epoch_time || [];

    // 차트가 없으면 초기화 (한 번만)
    if ((!lossChart || !accChart) && lossCanvas && accCanvas) {
      initializeCharts();
    }

    if (lossChart && epochs.length > 0) {
      lossChart.data.labels = epochs;
      lossChart.data.datasets[0].data = data.loss || [];
      lossChart.data.datasets[1].data = data.val_loss || [];
      lossChart.update("none"); // 애니메이션 없이 즉시 업데이트
    } else {
    }

    if (accChart && epochs.length > 0) {
      accChart.data.labels = epochs;
      accChart.data.datasets[0].data = data.acc || [];
      accChart.data.datasets[1].data = data.val_acc || [];
      accChart.update("none"); // 애니메이션 없이 즉시 업데이트
    }
    tableData =
      epochs.length > 0
        ? epochs.map((epochVal, i) => ({
            epoch: epochVal,
            loss: data.loss[i] !== null ? data.loss[i]?.toFixed(4) : "N/A",
            acc: data.acc[i] !== null ? data.acc[i]?.toFixed(4) : "N/A",
            val_loss: data.val_loss[i] !== null ? data.val_loss[i]?.toFixed(4) : "N/A",
            val_acc: data.val_acc[i] !== null ? data.val_acc[i]?.toFixed(4) : "N/A",
            epoch_time: epoch_times[i] != null ? formatDuration(epoch_times[i]) : "N/A"
          }))
        : [];
  }

  function handleClose() {
    if (lastLiveData && lastLiveData.status === "complete") {
      dispatch("close");
    } else {
      showConfirm = true;
    }
  }

  function handleConfirmClose() {
    showConfirm = false;
    dispatch("close");
  }

  function handleCancelClose() {
    showConfirm = false;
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

{#if open}
  <div class="modal-backdrop">
    <Tabs.Root value="result">
      <Tabs.List>
        <Tabs.Trigger value="result" class="!bg-[#eb7355]">결과</Tabs.Trigger>
        <Tabs.Trigger value="analysis" class="!bg-[#f8b443]">분석</Tabs.Trigger>
        <Tabs.Trigger value="test" class="!bg-[#6bbd8a]">테스트</Tabs.Trigger>
      </Tabs.List>
      <Tabs.Content value="result">
        <div class="modal-content bg-muted" role="presentation" on:click|stopPropagation>
          <div class="modal-header">
            <h2>학습 결과</h2>
            <button class="close-button" on:click={handleClose}><X /></button>
          </div>
          <div class="modal-body">
            {#if lastLiveData}
              <div class="status-header">
                <div class="status-indicator {lastLiveData.status}"></div>
                <p>{lastLiveData.message}</p>
                <div class="progress-bar-container">
                  <div
                    class="progress-bar"
                    style="width: {getProgressPercent(lastLiveData)}%;"
                  ></div>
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

            <div class="table-container">
              <table>
                <thead>
                  <tr>
                    <th>에포크</th>
                    <th>학습 손실</th>
                    <th>학습 정확도</th>
                    <th>검증 손실</th>
                    <th>검증 정확도</th>
                    <th>에포크 소요시간</th>
                  </tr>
                </thead>
                <tbody>
                  {#each tableData as row (row.epoch)}
                    <tr>
                      <td>{row.epoch}</td>
                      <td>{row.loss}</td>
                      <td>{row.acc}</td>
                      <td>{row.val_loss}</td>
                      <td>{row.val_acc}</td>
                      <td>{row.epoch_time}</td>
                    </tr>
                  {:else}
                    <tr><td colspan="6">학습 완료 시 최종 결과가 표시됩니다.</td></tr>
                  {/each}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </Tabs.Content>
      <Tabs.Content value="analysis">
        <div class="modal-content bg-muted" role="presentation" on:click|stopPropagation>
          <div class="modal-header">
            <h2>학습 분석</h2>
            <button class="close-button" on:click={handleClose}><X /></button>
          </div>
          <div class="modal-body"></div>
        </div>
      </Tabs.Content>
      <Tabs.Content value="test">
        <div class="modal-content bg-muted" role="presentation" on:click|stopPropagation>
          <div class="modal-header">
            <h2>테스트</h2>
            <button class="close-button" on:click={handleClose}><X /></button>
          </div>
          <div class="modal-body"></div>
        </div>
      </Tabs.Content>
    </Tabs.Root>

    <ConfirmationModal
      open={showConfirm}
      title="정말 학습하기를 종료하시겠습니까?"
      message="정보는 저장되지 않습니다."
      on:confirm={handleConfirmClose}
      on:cancel={handleCancelClose}
    />
  </div>
{/if}

<style>
  .modal-backdrop {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    background-color: rgba(0, 0, 0, 0.6);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 2000;
  }
  .modal-content {
    width: min(98vw, 1200px);
    max-width: 1200px;
    min-width: 320px;
    height: min(95vh, 900px);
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
  .modal-header h2 {
    margin: 0;
    font-size: 1.5rem;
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
  .table-container {
    max-height: 500px;
    min-height: 200px;
    overflow-y: auto;
    border: 1px solid var(--border);
    border-radius: 8px;
    min-width: 0;
    margin-top: 12px;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.9rem;
    min-width: 500px;
  }
  th,
  td {
    padding: 10px 12px;
    text-align: left;
    border-bottom: 1px solid var(--border);
  }
  th {
    background-color: var(--accent);
    position: sticky;
    top: 0;
  }
  tbody tr:nth-child(even) {
    background-color: var(--accent);
  }
  tbody tr:hover {
    background-color: var(--muted-foreground);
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
    .table-container {
      max-height: 150px;
    }
    table {
      font-size: 0.8rem;
      min-width: 350px;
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
    .table-container {
      max-height: 90px;
    }
    table {
      font-size: 0.7rem;
      min-width: 220px;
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
</style>
