<script>
  // @ts-nocheck
  import { createEventDispatcher } from "svelte";
  import LogLayerHistory from "$lib/components/modals/log/LogLayerHistory.svelte";
  import { Layers, X } from "@lucide/svelte";

  export let open = false;
  export let layerData = null;

  const dispatch = createEventDispatcher();

  function handleClose() {
    dispatch("close");
  }
</script>

{#if open}
  <div class="modal-backdrop">
    <div class="modal-content bg-background border-border border" role="dialog" aria-modal="true">
      <div class="modal-header">
        <div class="header-left">
          <Layers size={24} class="text-primary" />
          <h2>레이어 구성 히스토리</h2>
        </div>
        <button class="close-button" on:click={handleClose} title="닫기">
          <X size={20} />
        </button>
      </div>

      <div class="modal-body">
        <LogLayerHistory {layerData} />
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
    background-color: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 9999;
    backdrop-filter: blur(4px);
  }

  .modal-content {
    width: 90vw;
    max-width: 800px;
    max-height: 80vh;
    border-radius: 12px;
    box-shadow: 0 20px 40px rgba(0, 0, 0, 0.15);
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .modal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 20px 24px;
    border-bottom: 1px solid var(--border);
    background-color: var(--background);
  }

  .header-left {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .header-left h2 {
    margin: 0;
    font-size: 1.25rem;
    font-weight: 600;
    color: var(--foreground);
  }

  .close-button {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border: none;
    border-radius: 6px;
    background: transparent;
    color: var(--muted-foreground);
    cursor: pointer;
    transition: all 0.2s;
  }

  .close-button:hover {
    background-color: var(--muted);
    color: var(--foreground);
  }

  .modal-body {
    flex: 1;
    overflow-y: auto;
    padding: 0;
  }
</style>
