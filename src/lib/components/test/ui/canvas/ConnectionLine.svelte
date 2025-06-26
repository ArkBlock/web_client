<script>
  // @ts-nocheck

  import { blocks } from "$lib/stores/test/ui/blocks.js";
  import { connections } from "$lib/stores/test/ui/connections.js";
  import {
    TOTAL_LAYER_BLOCK_WIDTH,
    TOTAL_LAYER_BLOCK_HEIGHT,
    TOTAL_HANDLE_SIZE
  } from "$lib/constants.js";

  export let conn;

  $: fromBlock = $blocks.find((b) => b.id === conn.from);
  $: toBlock = $blocks.find((b) => b.id === conn.to);

  $: pathData = (() => {
    if (!fromBlock || !toBlock) return "";

    const handleHalf = TOTAL_HANDLE_SIZE / 2;
    const fromX = fromBlock.x + TOTAL_LAYER_BLOCK_WIDTH / 2;
    const fromY = fromBlock.y + TOTAL_LAYER_BLOCK_HEIGHT - handleHalf;
    const toX = toBlock.x + TOTAL_LAYER_BLOCK_WIDTH / 2;
    const toY = toBlock.y + handleHalf;

    const verticalOffset = Math.abs(toY - fromY) * 0.6;
    const controlPoint1 = `${fromX} ${fromY + verticalOffset}`;
    const controlPoint2 = `${toX} ${toY - verticalOffset}`;

    return `M ${fromX},${fromY} C ${controlPoint1}, ${controlPoint2}, ${toX},${toY}`;
  })();

  function deleteConnection() {
    connections.update((list) => list.filter((c) => c.id !== conn.id));
  }
</script>

{#if fromBlock && toBlock}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <g class="connection-group" on:dblclick|stopPropagation={deleteConnection}>
    <path d={pathData} stroke="transparent" stroke-width="20" fill="none" />
    <path d={pathData} stroke="#555" stroke-width="2.5" fill="none" class="connection-line" />
  </g>
{/if}

<style>
  .connection-group {
    cursor: pointer;
    pointer-events: all;
  }
  .connection-line {
    pointer-events: none;
    transition: stroke 0.2s ease;
  }
  .connection-group:hover .connection-line {
    stroke: #e67e22;
  }
</style>
