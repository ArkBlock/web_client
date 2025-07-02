<script>
  import { canvasView } from "$lib/stores/test/ui/canvasView.js";
  import { createEventDispatcher } from "svelte";

  const dispatch = createEventDispatcher();

  function zoomIn() {
    canvasView.update((v) => ({ ...v, zoom: Math.min(200, v.zoom + 10) }));
  }

  function zoomOut() {
    canvasView.update((v) => ({ ...v, zoom: Math.max(30, v.zoom - 10) }));
  }

  function resetView() {
    dispatch("reset");
  }
</script>

<div class="zoom-controls">
  <button class="zoom-btn" on:click={zoomIn}>+</button>
  <button class="zoom-btn" on:click={zoomOut}>-</button>
  <button class="zoom-btn reset-btn" on:click={resetView}>리셋</button>
</div>

<style>
  .zoom-controls {
    position: absolute;
    right: 16px;
    bottom: 16px;
    z-index: 10;
    display: flex;
    gap: 6px;
  }
  .zoom-btn {
    background: #fff;
    border: 1px solid #2980b9;
    color: #2980b9;
    border-radius: 4px;
    padding: 4px 10px;
    font-size: 1.2em;
    cursor: pointer;
    transition: background 0.15s;
  }
  .zoom-btn:hover {
    background: #2980b9;
    color: #fff;
  }
  .reset-btn {
    font-size: 0.95em;
  }
</style>
