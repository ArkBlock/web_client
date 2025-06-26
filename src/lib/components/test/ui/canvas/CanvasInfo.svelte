<script>
  import { canvasView } from "$lib/stores/test/ui/canvasView.js";
</script>

<div class="canvas-info">
  확대/축소: 마우스 휠 | 이동: 마우스 드래그
  <br />줌: <span>{$canvasView.zoom}%</span> | 위치: (<span>{$canvasView.x}</span>,
  <span>{$canvasView.y}</span>)
</div>

<style>
  .canvas-info {
    position: absolute;
    left: 20px;
    bottom: 20px;
    background: rgba(255, 255, 255, 0.85);
    border-radius: 6px;
    padding: 6px 14px;
    font-size: 0.96em;
    color: #555;
    z-index: 10;
    box-shadow: 0 1px 4px rgba(44, 62, 80, 0.07);
  }
</style>
