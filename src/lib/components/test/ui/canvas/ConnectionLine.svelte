<script>
  // @ts-nocheck
  import { createEventDispatcher, onMount } from "svelte";
  import { blocks } from "$lib/stores/test/ui/blocks.js";

  export let conn;

  let pathData = "";
  let isHovered = false;
  const dispatch = createEventDispatcher();

  onMount(() => {
    const unsubscribe = blocks.subscribe((allBlocks) => {
      const fromBlock = allBlocks.find((b) => b.id === conn.from);
      const toBlock = allBlocks.find((b) => b.id === conn.to);

      // 연결 차단: toBlock이 dataset/custom_dataset이면 연결선 그리지 않음
      if (
        toBlock &&
        (toBlock.apiData?.type === "dataset" || toBlock.apiData?.type === "custom_dataset")
      ) {
        pathData = "";
        return;
      }

      if (fromBlock && toBlock) {
        const fromEl = document.querySelector(`div[data-block-id='${conn.from}'] .layer-block`);
        const toEl = document.querySelector(`div[data-block-id='${conn.to}'] .layer-block`);

        if (fromEl && toEl) {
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

    return () => unsubscribe();
  });

  function handleDblClick(event) {
    event.stopPropagation();
    dispatch("deleteConnection", { id: conn.id });
  }
</script>

{#if pathData}
  <g class="connection-group">
    <path
      role="presentation"
      d={pathData}
      class="visible-line"
      class:hovered={isHovered}
      style="cursor: pointer; pointer-events: stroke;"
      on:mouseenter={() => (isHovered = true)}
      on:mouseleave={() => (isHovered = false)}
      on:dblclick={handleDblClick}
    />
    <!-- 추가: 클릭영역을 넓히기 위한 투명 path(아래쪽에 깔기, 이벤트만 받음) -->
    <path
      role="presentation"
      d={pathData}
      fill="none"
      stroke="transparent"
      stroke-width="16"
      style="pointer-events: stroke; cursor: pointer;"
      on:dblclick={handleDblClick}
      on:mouseenter={() => (isHovered = true)}
      on:mouseleave={() => (isHovered = false)}
    />
  </g>
{/if}

<style>
  .visible-line {
    stroke: var(--muted-foreground);
    stroke-width: 2;
    fill: none;
    transition:
      stroke 0.15s,
      stroke-width 0.15s;
    pointer-events: stroke;
  }
  .visible-line.hovered {
    stroke: #e67e22;
    stroke-width: 4;
  }
</style>
