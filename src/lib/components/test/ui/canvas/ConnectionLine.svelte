<script>
  // @ts-nocheck
  import { onMount } from "svelte";
  import { blocks } from "$lib/stores/test/ui/blocks.js";

  export let conn;

  let pathData = "";

  onMount(() => {
    // blocks 스토어의 데이터가 변경될 때마다 이 함수가 실행됩니다.
    const unsubscribe = blocks.subscribe((allBlocks) => {
      const fromBlock = allBlocks.find((b) => b.id === conn.from);
      const toBlock = allBlocks.find((b) => b.id === conn.to);

      if (fromBlock && toBlock) {
        // DOM에서 실제 블록 엘리먼트를 찾습니다.
        const fromEl = document.querySelector(`div[data-block-id='${conn.from}'] .layer-block`);
        const toEl = document.querySelector(`div[data-block-id='${conn.to}'] .layer-block`);

        if (fromEl && toEl) {
          // 실제 측정된 크기를 기반으로 시작점(p1)과 끝점(p2)을 정확히 계산합니다.
          const p1 = {
            x: fromBlock.x + fromEl.offsetWidth / 2,
            y: fromBlock.y + fromEl.offsetHeight
          };
          const p2 = {
            x: toBlock.x + toEl.offsetWidth / 2,
            y: toBlock.y
          };

          const yDiff = Math.abs(p2.y - p1.y);
          const controlPointOffset = Math.max(50, yDiff / 2);

          pathData = `M ${p1.x} ${p1.y} C ${p1.x} ${p1.y + controlPointOffset}, ${p2.x} ${p2.y - controlPointOffset}, ${p2.x} ${p2.y}`;
        }
      }
    });

    // 컴포넌트가 사라질 때 구독을 해제하여 메모리 누수를 방지합니다.
    return () => unsubscribe();
  });
</script>

{#if pathData}
  <!-- 더블클릭, mousedown 등 모든 이벤트 핸들러를 제거하여 순수하게 그리기만 합니다. -->
  <g class="connection-group">
    <path d={pathData} class="visible-line" />
  </g>
{/if}

<style>
  .visible-line {
    stroke: #34495e;
    stroke-width: 2;
    fill: none;
  }
</style>
