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
   * @property {(number | null)[]} epoch_time
   * @property {number | null} total_time
   * @property {boolean} isComplete
   * @property {number} total_epochs
   */

  export let open = false;
  export let liveData = null;
  export let errorMessages = [];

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
              yAxisID: "y",
              // 학습 손실: 점선
              borderDash: [5, 5]
            },
            {
              label: "검증 손실",
              data: [],
              borderColor: "rgba(241, 196, 15, 1)",
              backgroundColor: "rgba(241, 196, 15, 0.2)",
              fill: false,
              // [수정] 검증 손실을 실선으로 변경 (borderDash 속성 제거)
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
              yAxisID: "y",
              // 학습 정확도: 점선
              borderDash: [5, 5]
            },
            {
              label: "검증 정확도",
              data: [],
              borderColor: "rgba(46, 204, 113, 1)",
              backgroundColor: "rgba(46, 204, 113, 0.2)",
              fill: false,
              // 검증 정확도: 실선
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

  $: if (liveData) {
    updateChartsAndTable(liveData);
  }

  function updateChartsAndTable(data) {
    const epochs = data.epochs || [];
    const epoch_times = data.epoch_time || [];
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
    tableData =
      epochs.length > 0
        ? epochs.map((epochVal, i) => ({
            epoch: epochVal,
            loss: data.loss[i] !== null ? data.loss[i]?.toFixed(4) : "N/A",
            acc: data.acc[i] !== null ? data.acc[i]?.toFixed(4) : "N/A",
            val_loss: data.val_loss[i] !== null ? data.val_loss[i]?.toFixed(4) : "N/A",
            val_acc: data.val_acc[i] !== null ? data.val_acc[i]?.toFixed(4) : "N/A",
            epoch_time:
              epoch_times[i] != null ? formatDuration(getTotalTimeSeconds(epoch_times[i])) : "N/A"
          }))
        : [];
  }

  function handleClose() {
    dispatch("close");
    tableData = [];
  }

  function getTotalTimeSeconds(raw) {
    if (raw == null) return null;
    return raw / 1000; // 무조건 ms → 초로 변환
  }

  function formatDuration(seconds) {
    if (seconds == null) return "N/A";
    if (seconds < 1) return `${(seconds * 1000).toFixed(2)}ms`; // 1초 미만이면 ms 단위
    return `${seconds.toFixed(3)}초`; // 1초 이상이면 초 단위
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
      <div class="modal-body modal-body-with-sidebar">
        <!-- 오류 사이드바 -->
        <aside class="error-sidebar">
          <h3>오류 목록</h3>
          <ul>
            {#if errorMessages && errorMessages.length > 0}
              {#each errorMessages as err, i}
                <li class="error-item">{err}</li>
              {/each}
            {:else}
              <li class="no-error">오류 없음</li>
            {/if}
          </ul>
        </aside>
        <!-- 기존 메인 컨텐츠 -->
        <div class="main-modal-content">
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
            <table>
              <thead>
                <tr>
                  <th>Epoch</th>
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
  .modal-body-with-sidebar {
    display: flex;
    flex-direction: row;
    gap: 0;
    height: 100%;
    min-height: 0;
  }
  .error-sidebar {
    width: 320px;
    min-width: 220px;
    max-width: 400px;
    background: #fff7f7;
    border-right: 1px solid #f1c0c0;
    padding: 18px 12px 18px 18px;
    overflow-y: auto;
    height: 100%;
    box-sizing: border-box;
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
  }
  .error-sidebar h3 {
    margin: 0 0 12px 0;
    font-size: 1.1rem;
    color: #e74c3c;
    font-weight: 700;
  }
  .error-sidebar ul {
    list-style: none;
    padding: 0;
    margin: 0;
    flex: 1 1 auto;
    overflow-y: auto;
  }
  .error-item {
    color: #c0392b;
    background: #fff0f0;
    border-radius: 6px;
    padding: 8px 10px;
    margin-bottom: 8px;
    font-size: 0.98rem;
    word-break: break-all;
  }
  .no-error {
    color: #888;
    text-align: center;
    padding: 16px 0;
  }
  .main-modal-content {
    flex: 1 1 0;
    min-width: 0;
    padding-left: 32px;
    display: flex;
    flex-direction: column;
    gap: 20px;
    height: 100%;
    overflow: auto;
  }
</style>
