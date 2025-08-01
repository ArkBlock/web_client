<script>
  // @ts-nocheck
  import { createEventDispatcher, onMount } from "svelte";

  export let blocks;

  export let conn;

  let pathData = "";
  let isHovered = false;
  const dispatch = createEventDispatcher();

  onMount(() => {
    const unsubscribe = blocks.subscribe((allBlocks) => {
      const fromBlock = allBlocks.find((b) => b.id === conn.from);
      const toBlock = allBlocks.find((b) => b.id === conn.to);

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

        if (!fromEl || !toEl) {
          pathData = "";
          return;
        }

        const startX = fromBlock.x + fromEl.offsetWidth / 2;
        const startY = fromBlock.y + fromEl.offsetHeight;
        const endX = toBlock.x + toEl.offsetWidth / 2;
        const endY = toBlock.y;

        if (conn.from >= conn.to) {
          const w = fromEl.offsetWidth;
          const h = fromEl.offsetHeight;

          const startX = fromBlock.x + w / 2;
          const startY = fromBlock.y + h;

          const endX = toBlock.x + w / 2;
          const endY = toBlock.y;

          const rX = Math.max(300, h) * (startX - endX > 0 ? -1 : 1);
          const rY = Math.max(250, w);

          pathData = [
            `M ${startX} ${startY}`,
            `C ${startX + rX} ${startY + rY}`,
            `  ${endX + rX} ${endY - rY}`,
            `  ${endX} ${endY}`
          ].join(" ");
          return;
        }

        // 일반 연결
        const yDiff = Math.abs(endY - startY);
        const controlPointOffset = Math.max(50, yDiff / 2);

        pathData =
          `M ${startX} ${startY}` +
          ` C ${startX} ${startY + controlPointOffset}` +
          `, ${endX} ${endY - controlPointOffset}` +
          `, ${endX} ${endY}`;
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
