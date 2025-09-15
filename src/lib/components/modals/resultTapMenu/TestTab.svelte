<script>
  import { X } from "@lucide/svelte";

  export let handleClose = null;
  export let projectName = "테스트";
</script>

<div class="modal-content bg-muted" role="presentation" on:click|stopPropagation>
  <div class="modal-header">
    <h2>{projectName === "임시 저장" ? "테스트" : projectName}</h2>
    <button class="close-button" on:click={handleClose}><X /></button>
  </div>
  <div class="modal-body"></div>
</div>

<style>
  .modal-content {
    width: min(98vw, 1200px);
    max-width: 1200px;
    min-width: 320px;
    height: min(95vh, 1100px);
    min-height: 320px;
    border-radius: 12px;
    box-shadow: 0 5px 20px rgba(0, 0, 0, 0.3);
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  .modal-header {
    padding: 16px 24px;
    border-bottom: 1px solid var(--border);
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
    min-width: 0;
    min-height: 0;
  }
</style>
