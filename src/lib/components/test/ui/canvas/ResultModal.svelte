<script>
  // @ts-nocheck
  /* eslint-disable */
  import { onMount, onDestroy } from "svelte";
  import Chart from "chart.js/auto";
  import { X } from "@lucide/svelte";
  import { createEventDispatcher } from "svelte";

  export let open = false;
  export let liveData = null;

  const dispatch = createEventDispatcher();

  let chartCanvas;
  let chart;
  let tableData = [];

  onMount(() => {
    const ctx = chartCanvas.getContext("2d");
    chart = new Chart(ctx, {
      type: "line",
      data: {
        labels: [],
        datasets: [
          {
            label: "Loss",
            data: [],
            borderColor: "rgba(231, 76, 60, 1)",
            backgroundColor: "rgba(231, 76, 60, 0.2)",
            fill: false,
            yAxisID: "y"
          },
          {
            label: "Accuracy",
            data: [],
            borderColor: "rgba(52, 152, 219, 1)",
            backgroundColor: "rgba(52, 152, 219, 0.2)",
            fill: false,
            yAxisID: "y1"
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        scales: {
          x: { title: { display: true, text: "Epoch" } },
          y: {
            type: "linear",
            display: true,
            position: "left",
            title: { display: true, text: "Loss" }
          },
          y1: {
            type: "linear",
            display: true,
            position: "right",
            title: { display: true, text: "Accuracy" },
            grid: { drawOnChartArea: false }
          }
        },
        plugins: {
          legend: { position: "top" },
          title: { display: true, text: "실시간 학습 현황" }
        }
      }
    });

    return () => {
      if (chart) {
        chart.destroy();
      }
    };
  });

  $: if (liveData && chart) {
    updateChartAndTable(liveData);
  }

  function updateChartAndTable(data) {
    // Canvas.svelte에서 이미 클라이언트 에포크 카운터를 기반으로 배열을 만들었으므로 그대로 사용
    chart.data.labels = data.epochs || [];
    chart.data.datasets[0].data = data.loss || [];
    chart.data.datasets[1].data = data.acc || [];

    let valLossDataset = chart.data.datasets.find((ds) => ds.label === "Validation Loss");
    if (data.val_loss && data.val_loss.length > 0) {
      if (!valLossDataset) {
        valLossDataset = {
          label: "Validation Loss",
          data: [],
          borderColor: "rgba(241, 196, 15, 1)",
          backgroundColor: "rgba(241, 196, 15, 0.2)",
          fill: false,
          borderDash: [5, 5],
          yAxisID: "y"
        };
        chart.data.datasets.push(valLossDataset);
      }
      valLossDataset.data = data.val_loss;
    } else if (valLossDataset) {
      valLossDataset.data = [];
    }

    let valAccDataset = chart.data.datasets.find((ds) => ds.label === "Validation Accuracy");
    if (data.val_acc && data.val_acc.length > 0) {
      if (!valAccDataset) {
        valAccDataset = {
          label: "Validation Accuracy",
          data: [],
          borderColor: "rgba(46, 204, 113, 1)",
          backgroundColor: "rgba(46, 204, 113, 0.2)",
          fill: false,
          borderDash: [5, 5],
          yAxisID: "y1"
        };
        chart.data.datasets.push(valAccDataset);
      }
      valAccDataset.data = data.val_acc;
    } else if (valAccDataset) {
      valAccDataset.data = [];
    }

    chart.update(); // 차트 업데이트 호출 (핵심!)

    // 테이블 데이터 업데이트 (epochs, loss, acc의 최신 상태를 반영)
    // loss, acc는 Canvas에서 null 처리했으므로, 테이블에서도 그대로 사용
    tableData =
      data.epochs && data.epochs.length > 0
        ? data.epochs
            .map((epochVal, i) => ({
              epoch: epochVal, // Canvas에서 1부터 시작하는 에포크 번호로 만들었으므로 그대로 사용
              loss: data.loss[i] !== null ? data.loss[i]?.toFixed(4) : "N/A", // null 값 처리
              acc: data.acc[i] !== null ? data.acc[i]?.toFixed(4) : "N/A", // null 값 처리
              val_loss: data.val_loss[i] ? data.val_loss[i]?.toFixed(4) : "N/A",
              val_acc: data.val_acc[i] ? data.val_acc[i]?.toFixed(4) : "N/A"
            }))
            .reverse()
        : []; // 최신 에포크가 위에 오도록 역순 정렬
  }

  function handleClose() {
    dispatch("close"); // 상위 컴포넌트(Canvas)로 close 이벤트를 전달
  }
</script>

{#if open}
  <div class="modal-backdrop">
    <div class="modal-content" on:click|stopPropagation>
      <div class="modal-header">
        <h2>학습 결과</h2>
        <button class="close-button" on:click={handleClose}><X /></button>
      </div>
      <div class="modal-body">
        {#if liveData}
          <div class="status-header">
            <div class="status-indicator {liveData.status}"></div>
            <p>{liveData.message}</p>
            {#if liveData.status === "training"}
              <div class="progress-bar-container">
                <div
                  class="progress-bar"
                  style="width: {(liveData.epochs && liveData.total_epochs
                    ? liveData.epochs.length / liveData.total_epochs
                    : 0) * 100}%;"
                ></div>
              </div>
            {/if}
          </div>
          {#if liveData.status === "complete"}
            <div class="summary">
              <p><strong>총 학습 시간:</strong> {liveData.total_time?.toFixed(2)}초</p>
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
        <div class="chart-container">
          <canvas bind:this={chartCanvas}></canvas>
        </div>
        <div class="table-container">
          <h3>상세 결과</h3>
          <table>
            <thead>
              <tr
                ><th>Epoch</th><th>Loss</th><th>Accuracy</th><th>Val Loss</th><th>Val Accuracy</th
                ></tr
              >
            </thead>
            <tbody>
              {#each tableData as row}
                <tr
                  ><td>{row.epoch}</td><td>{row.loss}</td><td>{row.acc}</td><td>{row.val_loss}</td
                  ><td>{row.val_acc}</td></tr
                >
              {:else}
                <tr><td colspan="5">아직 학습 데이터가 없습니다.</td></tr>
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
  .chart-container {
    position: relative;
    flex: 1;
    min-height: 300px;
  }
  .table-container {
    flex-shrink: 0;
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
    transition: width 0.3s ease-in-out;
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
</style>
