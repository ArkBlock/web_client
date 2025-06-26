<script>
  // @ts-nocheck

  import { onDestroy } from "svelte";
  import { Chart } from "chart.js/auto";
  import { X } from "@lucide/svelte";
  import * as Table from "$lib/components/ui/table/index.js";

  export let open = false;
  export let result;

  let canvasElement;
  let chartInstance = null;
  let tableRows = [];

  $: if (result) {
    const labels = result.loss.map((_, i) => `Epoch ${i + 1}`);
    tableRows = labels.map((label, i) => ({
      epoch: label,
      loss: result.loss[i]?.toFixed(4) ?? "N/A",
      acc: result.acc[i]?.toFixed(4) ?? "N/A",
      val_loss: result.val_loss[i]?.toFixed(4) ?? "N/A",
      val_acc: result.val_acc[i]?.toFixed(4) ?? "N/A"
    }));
  }

  $: if (open && canvasElement && result && Array.isArray(result.loss)) {
    if (chartInstance) chartInstance.destroy();
    chartInstance = new Chart(canvasElement, {
      type: "line",
      data: {
        labels: result.loss.map((_, i) => `Epoch ${i + 1}`),
        datasets: [
          { label: "Loss (손실)", data: result.loss, borderColor: "#e74c3c", fill: false },
          { label: "Accuracy (정확도)", data: result.acc, borderColor: "#3498db", fill: false },
          {
            label: "Val Loss (검증 손실)",
            data: result.val_loss,
            borderColor: "#f1c40f",
            fill: false
          },
          {
            label: "Val Accuracy (검증 정확도)",
            data: result.val_acc,
            borderColor: "#2ecc71",
            fill: false
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { title: { display: true, text: "학습 과정 그래프", font: { size: 18 } } }
      }
    });
  }

  onDestroy(() => {
    if (chartInstance) chartInstance.destroy();
  });
</script>

{#if open}
  <div class="modal-overlay" role="dialog" aria-modal="true">
    <!-- [핵심 수정] on:click|stopPropagation을 추가하여 내부 클릭 이벤트가 오버레이로 전파되지 않도록 함 -->
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="modal-content" on:click|stopPropagation>
      <button class="close-button" on:click={() => (open = false)}>
        <X size={24} />
      </button>

      <h2 class="modal-title">학습 완료</h2>
      <div class="modal-body">
        <p>총 학습 시간: <strong>{result?.duration}ms</strong></p>
        <div class="chart-container">
          <canvas bind:this={canvasElement}></canvas>
        </div>
        <div class="table-container">
          <h4 class="table-title">상세 결과</h4>

          <Table.Root>
            <Table.Header>
              <Table.Row>
                <Table.Head>Epoch</Table.Head>
                <Table.Head>Loss</Table.Head>
                <Table.Head>Accuracy</Table.Head>
                <Table.Head>Val Loss</Table.Head>
                <Table.Head>Val Accuracy</Table.Head>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {#each tableRows as row (row.epoch + row.loss + row.val_acc)}
                <Table.Row>
                  <Table.Cell>{row.epoch}</Table.Cell>
                  <Table.Cell>{row.loss}</Table.Cell>
                  <Table.Cell>{row.acc}</Table.Cell>
                  <Table.Cell>{row.val_loss}</Table.Cell>
                  <Table.Cell>{row.val_acc}</Table.Cell>
                </Table.Row>
              {/each}
            </Table.Body>
          </Table.Root>
        </div>
      </div>
    </div>
  </div>
{/if}

<style>
  .modal-overlay {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    background-color: rgba(0, 0, 0, 0.6);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 9999;
  }
  .modal-content {
    position: relative;
    background: white;
    padding: 2rem;
    border-radius: 12px;
    box-shadow: 0 5px 15px rgba(0, 0, 0, 0.3);
    width: 90%;
    max-width: 800px;
    max-height: 90vh;
    display: flex;
    flex-direction: column;
    color: #333;
  }
  .close-button {
    position: absolute;
    top: 15px;
    right: 15px;
    background: none;
    border: none;
    cursor: pointer;
    padding: 5px;
    color: #666;
    transition: color 0.2s;
    z-index: 10;
  }
  .close-button:hover {
    color: #333;
  }
  .modal-title {
    font-size: 1.75rem;
    font-weight: bold;
    margin-bottom: 1rem;
    color: #111;
  }
  .modal-body {
    overflow-y: auto;
    flex-grow: 1;
    -ms-overflow-style: none;
    scrollbar-width: none;
  }
  .modal-body::-webkit-scrollbar {
    display: none;
  }
  .chart-container {
    position: relative;
    height: 300px;
    margin-top: 1rem;
    margin-bottom: 2rem;
  }
  .table-title {
    font-size: 1.25rem;
    font-weight: 600;
    margin-bottom: 0.5rem;
  }
</style>
