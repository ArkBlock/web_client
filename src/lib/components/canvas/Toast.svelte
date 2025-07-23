<script>
  //@ts-nocheck
  import { createEventDispatcher, onMount } from "svelte";
  import { CheckCircle } from "@lucide/svelte";

  export let message = "";
  export let type = "success"; // 'success', 'error', 'info'
  export let duration = 2500; // 2.5초
  export let show = false;

  const dispatch = createEventDispatcher();
  let timeoutId;

  $: if (show && message) {
    if (timeoutId) clearTimeout(timeoutId);
    timeoutId = setTimeout(() => {
      dispatch("close");
    }, duration);
  }

  onMount(() => {
    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  });

  function handleClose() {
    dispatch("close");
  }
</script>

{#if show}
  <div class="toast-container">
    <div class="toast {type}" role="alert">
      <div class="toast-content">
        <CheckCircle size={20} class="toast-icon" />
        <span class="toast-message">{message}</span>
      </div>
      <button class="toast-close" on:click={handleClose} aria-label="닫기"> × </button>
    </div>
  </div>
{/if}

<style>
  .toast-container {
    position: fixed;
    top: 20px;
    right: 20px;
    z-index: 9999;
    pointer-events: none;
  }

  .toast {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-width: 300px;
    max-width: 400px;
    padding: 12px 16px;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    background: white;
    border-left: 4px solid;
    pointer-events: auto;
    animation: slideIn 0.3s ease-out;
  }

  .toast.success {
    border-left-color: #10b981;
    background: #f0fdf4;
  }

  .toast.error {
    border-left-color: #ef4444;
    background: #fef2f2;
  }

  .toast.info {
    border-left-color: #3b82f6;
    background: #eff6ff;
  }

  .toast-content {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: 1;
  }

  .toast-icon {
    color: #10b981;
    flex-shrink: 0;
  }

  .toast-message {
    font-size: 14px;
    font-weight: 500;
    color: #374151;
    line-height: 1.4;
  }

  .toast-close {
    background: none;
    border: none;
    font-size: 18px;
    color: #6b7280;
    cursor: pointer;
    padding: 0;
    width: 20px;
    height: 20px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 4px;
    margin-left: 8px;
    transition:
      background-color 0.2s,
      color 0.2s;
  }

  .toast-close:hover {
    background-color: #f3f4f6;
    color: #374151;
  }

  @keyframes slideIn {
    from {
      transform: translateX(100%);
      opacity: 0;
    }
    to {
      transform: translateX(0);
      opacity: 1;
    }
  }
</style>
