<script>
  // @ts-nocheck
  /* eslint-disable */
  import { onMount, onDestroy } from "svelte";
  import Chart from "chart.js/auto";
  import { X } from "@lucide/svelte";
  import { createEventDispatcher } from "svelte";

  /**
   * @typedef {object} LiveData
   * @property {string} status
   * @property {string} message
   * @property {number[]} epochs
   * @property {(number | null)[]} loss
   * @property {(number | null)[]} acc
   * @property {(number | null)[]} val_loss
   * @property {(number | null)[]} val_acc
   * @property {number | null} total_time
   * @property {boolean} isComplete
   * @property {number} total_epochs
   */

  export let open = false;
  export let liveData = null;

  const dispatch = createEventDispatcher();

  let lossCanvas;
  let accCanvas;
  let lossChart;
  let accChart;
  let tableData = [];

  onMount(() => {
    const lossCtx = lossCanvas.getContext("2d");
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
              yAxisID: "y"
            },
            {
              label: "검증 손실",
              data: [],
              borderColor: "rgba(241, 196, 15, 1)",
              backgroundColor: "rgba(241, 196, 15, 0.2)",
              fill: false,
              borderDash: [5, 5],
              yAxisID: "y"
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: false,
          scales: {
            x: { title: { display: true, text: "Epoch" } },
            y: { min: 0, title: { display: true, text: "손실(Loss)" } }
          },
          plugins: {
            legend: { position: "top" },
            title: { display: true, text: "손실 그래프" }
          }
        }
      });
    }

    const accCtx = accCanvas.getContext("2d");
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
              yAxisID: "y"
            },
            {
              label: "검증 정확도",
              data: [],
              borderColor: "rgba(46, 204, 113, 1)",
              backgroundColor: "rgba(46, 204, 113, 0.2)",
              fill: false,
              borderDash: [5, 5],
              yAxisID: "y"
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: false,
          scales: {
            x: { title: { display: true, text: "Epoch" } },
            y: { min: 0, max: 1, title: { display: true, text: "정확도(Accuracy)" } }
          },
          plugins: {
            legend: { position: "top" },
            title: { display: true, text: "정확도 그래프" }
          }
        }
      });
    }

    return () => {
      if (lossChart) lossChart.destroy();
      if (accChart) accChart.destroy();
    };
  });

  // liveData가 바뀔 때마다 항상 tableData를 새 배열로 할당(반응성 보장)
  $: if (liveData) {
    updateChartsAndTable(liveData);
  }

  function updateChartsAndTable(data) {
    const epochs = data.epochs || [];

    if (lossChart) {
      lossChart.data.labels = epochs;
      lossChart.data.datasets[0].data = data.loss || [];
      lossChart.data.datasets[1].data = data.val_loss || [];
      lossChart.update();
    }

    if (accChart) {
      accChart.data.labels = epochs;
      accChart.data.datasets[0].data = data.acc || [];
      accChart.data.datasets[1].data = data.val_acc || [];
      accChart.update();
    }

    // reverse() 제거: Epoch 1이 위에, 2, 3, ... 순서로 아래로
    tableData =
      epochs.length > 0
        ? epochs.map((epochVal, i) => ({
            epoch: epochVal,
            loss: data.loss[i] !== null ? data.loss[i]?.toFixed(4) : "N/A",
            acc: data.acc[i] !== null ? data.acc[i]?.toFixed(4) : "N/A",
            val_loss: data.val_loss[i] !== null ? data.val_loss[i]?.toFixed(4) : "N/A",
            val_acc: data.val_acc[i] !== null ? data.val_acc[i]?.toFixed(4) : "N/A"
          }))
        : [];
  }

  function handleClose() {
    dispatch("close");
    tableData = []; // 모달 닫을 때도 초기화(안해도 되지만 안전하게)
  }

  // ms/초 단위 자동 변환
  function getTotalTimeSeconds(raw) {
    if (raw == null) return null;
    if (raw > 1000) return raw / 1000;
    return raw;
  }

  function formatDuration(seconds) {
    if (seconds == null) return "N/A";
    if (seconds < 1) {
      const ms = seconds * 1000;
      return `${ms.toFixed(0)} ms`;
    } else {
      const h = Math.floor(seconds / 3600);
      const m = Math.floor((seconds % 3600) / 60);
      const s = seconds % 60;
      if (h > 0) return `${h}h ${m}m ${s.toFixed(2)}s`;
      if (m > 0) return `${m}m ${s.toFixed(2)}s`;
      return `${s.toFixed(2)}s`;
    }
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
    <div class="modal-content" role="presentation" on:click|stopPropagation>
      <div class="modal-header">
        <h2>학습 결과</h2>
        <button class="close-button" on:click={handleClose}><X /></button>
      </div>
      <div class="modal-body">
        {#if liveData}
          <div class="status-header">
            <div class="status-indicator {liveData.status}"></div>
            <p>{liveData.message}</p>
            <div class="progress-bar-container">
              <div class="progress-bar" style="width: {getProgressPercent(liveData)}%;"></div>
            </div>
          </div>
          {#if liveData.status === "complete"}
            <div class="summary">
              <p>
                <strong>총 학습 시간:</strong>
                {formatDuration(getTotalTimeSeconds(liveData.total_time))}
              </p>
              <p>
                <strong>최종 정확도:</strong>
                {liveData.acc &&
                liveData.acc.length > 0 &&
                liveData.acc[liveData.acc.length - 1] !== null
                  ? liveData.acc[liveData.acc.length - 1]?.toFixed(4)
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
          <h3>상세 결과</h3>
          <table>
            <thead>
              <tr>
                <th>Epoch</th>
                <th>학습 손실</th>
                <th>학습 정확도</th>
                <th>검증 손실</th>
                <th>검증 정확도</th>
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
                </tr>
              {:else}
                <tr><td colspan="5">학습 완료 시 최종 결과가 표시됩니다.</td></tr>
              {/each}
            </tbody>
          </table>
        </div>
      </div>
    </div>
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
    width: 90%;
    max-width: 1200px;
    height: 90%;
    background: white;
    border-radius: 12px;
    box-shadow: 0 5px 20px rgba(0, 0, 0, 0.3);
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  .modal-header {
    padding: 16px 24px;
    border-bottom: 1px solid #eee;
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
  }
  .status-header {
    padding: 12px;
    border-radius: 8px;
    background-color: #f4f6f8;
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
    background-color: #3498db;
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
    background-color: #e0e0e0;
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
    background-color: #e8f6f3;
    border: 1px solid #d0e9e1;
    border-radius: 8px;
    display: flex;
    gap: 24px;
    flex-shrink: 0;
  }
  .charts-container {
    display: flex;
    gap: 20px;
    flex-wrap: wrap;
  }
  .chart-wrapper {
    flex: 1 1 45%;
    min-height: 300px;
    position: relative;
  }
  .table-container {
    max-height: 250px;
    overflow-y: auto;
    border: 1px solid #ddd;
    border-radius: 8px;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.9rem;
  }
  th,
  td {
    padding: 10px 12px;
    text-align: left;
    border-bottom: 1px solid #eee;
  }
  th {
    background-color: #f9f9f9;
    position: sticky;
    top: 0;
  }
  tbody tr:nth-child(even) {
    background-color: #fcfcfc;
  }
  tbody tr:hover {
    background-color: #f1f1f1;
  }
</style>
