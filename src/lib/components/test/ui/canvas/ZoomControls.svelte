<script>
  // @ts-nocheck
  import { canvasView } from "$lib/stores/test/ui/canvasView.js";
  import { createEventDispatcher } from "svelte";

  const dispatch = createEventDispatcher();

  let container = null;
  let mouseX = 0;
  let mouseY = 0;

  // 마우스가 캔버스 위에 있을 때마다 좌표 저장
  function handleMouseMove(e) {
    if (!container) return;
    const rect = container.getBoundingClientRect();
    mouseX = e.clientX - rect.left;
    mouseY = e.clientY - rect.top;
  }

  // 마우스 기준 줌
  function zoomBy(delta) {
    canvasView.update((v) => {
      const minZoom = 30;
      const maxZoom = 200;
      const oldZoom = v.zoom;
      const newZoom = Math.max(minZoom, Math.min(maxZoom, oldZoom + delta));
      if (oldZoom === newZoom) return v;

      // 마우스가 가리키는 월드 좌표
      const worldX = (mouseX - v.x) / oldZoom;
      const worldY = (mouseY - v.y) / oldZoom;
      // 줌 후, 마우스가 같은 월드 좌표를 가리키게 x, y 보정
      const newX = mouseX - worldX * newZoom;
      const newY = mouseY - worldY * newZoom;

      return { ...v, x: newX, y: newY, zoom: newZoom };
    });
  }

  function zoomIn() {
    zoomBy(10);
  }

  function zoomOut() {
    zoomBy(-10);
  }

  function resetView() {
    dispatch("reset");
  }
</script>

<!-- 반드시 캔버스 전체를 감싸는 가장 바깥쪽 div에 bind:this={container}와 on:mousemove 추가 -->
<div
  role="presentation"
  bind:this={container}
  class="zoom-controls"
  on:mousemove={handleMouseMove}
  on:mouseenter={handleMouseMove}
  style="user-select: none;"
>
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
    user-select: none;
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
    user-select: none;
  }
  .zoom-btn:hover {
    background: #2980b9;
    color: #fff;
  }
  .reset-btn {
    font-size: 0.95em;
  }
</style>
