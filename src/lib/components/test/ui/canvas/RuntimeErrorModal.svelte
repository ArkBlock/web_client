<script>
  // @ts-nocheck
  import { createEventDispatcher } from "svelte";
  import { X, AlertTriangle } from "@lucide/svelte";

  export let open = false;
  export let errorMessage = "";

  const dispatch = createEventDispatcher();

  function handleClose() {
    dispatch("close");
  }

  function handleKeydown(e) {
    if (e.key === "Escape") {
      handleClose();
    }
  }
</script>

<svelte:window on:keydown={handleKeydown} />

{#if open}
  <div class="modal-backdrop" role="presentation" on:click={handleClose} on:keydown={handleKeydown}>
    <div
      class="modal-content"
      role="dialog"
      aria-modal="true"
      tabindex="0"
      on:click|stopPropagation
      on:keydown={handleKeydown}
    >
      <div class="modal-header">
        <div class="header-content">
          <AlertTriangle size={24} color="#e74c3c" />
          <h2>런타임 오류</h2>
        </div>
        <button class="close-button" on:click={handleClose} title="닫기">
          <X size={20} />
        </button>
      </div>
      <div class="modal-body">
        <div class="error-content">
          <p class="error-description">
            학습 중에 런타임 오류가 발생했습니다. 아래 오류 메시지를 확인하여 문제를 해결해주세요.
          </p>
          <div class="error-message-container">
            <pre class="error-message">{errorMessage}</pre>
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn-close" on:click={handleClose}>확인</button>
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
    background-color: rgba(0, 0, 0, 0.6);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 2000;
  }

  .modal-content {
    width: 90%;
    max-width: 800px;
    max-height: 80vh;
    background: white;
    border-radius: 12px;
    box-shadow: 0 5px 20px rgba(0, 0, 0, 0.3);
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .modal-header {
    padding: 20px 24px;
    border-bottom: 1px solid #eee;
    display: flex;
    justify-content: space-between;
    align-items: center;
    background-color: #fef2f2;
    border-top-left-radius: 12px;
    border-top-right-radius: 12px;
  }

  .header-content {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .header-content h2 {
    margin: 0;
    font-size: 1.5rem;
    color: #dc2626;
    font-weight: 600;
  }

  .close-button {
    background: none;
    border: none;
    cursor: pointer;
    padding: 8px;
    border-radius: 6px;
    color: #666;
    transition: background-color 0.2s;
  }

  .close-button:hover {
    background-color: #f3f4f6;
    color: #333;
  }

  .modal-body {
    flex-grow: 1;
    padding: 24px;
    overflow-y: auto;
  }

  .error-content {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .error-description {
    margin: 0;
    color: #374151;
    font-size: 1rem;
    line-height: 1.5;
  }

  .error-message-container {
    background-color: #f8f9fa;
    border: 1px solid #e5e7eb;
    border-radius: 8px;
    padding: 16px;
    max-height: 400px;
    overflow-y: scroll;
    overflow-x: auto;
  }

  .error-message-container::-webkit-scrollbar {
    width: 8px;
    height: 8px;
  }

  .error-message-container::-webkit-scrollbar-track {
    background: #f1f1f1;
    border-radius: 4px;
  }

  .error-message-container::-webkit-scrollbar-thumb {
    background: #c1c1c1;
    border-radius: 4px;
  }

  .error-message-container::-webkit-scrollbar-thumb:hover {
    background: #a8a8a8;
  }

  .error-message {
    margin: 0;
    font-family: "Monaco", "Menlo", "Ubuntu Mono", monospace;
    font-size: 0.875rem;
    line-height: 1.5;
    color: #dc2626;
    white-space: pre-wrap;
    word-break: break-word;
  }

  .modal-footer {
    padding: 16px 24px;
    border-top: 1px solid #eee;
    display: flex;
    justify-content: flex-end;
    background-color: #f9fafb;
  }

  .btn-close {
    background-color: #dc2626;
    color: white;
    border: none;
    border-radius: 6px;
    padding: 10px 20px;
    font-size: 0.875rem;
    font-weight: 500;
    cursor: pointer;
    transition: background-color 0.2s;
  }

  .btn-close:hover {
    background-color: #b91c1c;
  }

  .btn-close:focus {
    outline: 2px solid #dc2626;
    outline-offset: 2px;
  }
</style>
