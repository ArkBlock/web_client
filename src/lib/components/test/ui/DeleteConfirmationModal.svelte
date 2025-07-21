<script lang="ts">
  import { createEventDispatcher, onMount } from "svelte";
  import { X } from "@lucide/svelte";

  export let open = false;
  export let title = "삭제 확인";
  export let message = "정말 삭제하시겠습니까?";

  const dispatch = createEventDispatcher();
  let yesButton: HTMLButtonElement | null = null;

  onMount(() => {
    if (yesButton) {
      yesButton.focus();
    }
  });

  $: if (open && yesButton) {
    // 모달이 열릴 때 "예" 버튼에 포커스
    setTimeout(() => yesButton && yesButton.focus(), 100);
  }

  function handleYes() {
    dispatch("confirm");
  }

  function handleNo() {
    dispatch("cancel");
  }

  function handleClose() {
    dispatch("cancel");
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      event.preventDefault();
      handleClose();
    }
  }
</script>

{#if open}
  <div class="modal-overlay" role="presentation" on:keydown={handleKeydown}>
    <div class="modal-content" role="dialog" aria-labelledby="modal-title">
      <div class="modal-header">
        <h3 id="modal-title" class="modal-title">{title}</h3>
        <button class="close-button" on:click={handleClose} aria-label="닫기">
          <X size={20} />
        </button>
      </div>

      <div class="modal-body">
        <p class="modal-message">{message}</p>
      </div>

      <div class="modal-footer">
        <!--
          autofocus 속성은 접근성 경고(a11y_autofocus)를 유발하므로 사용하지 않고,
          프로그램적으로 포커스를 맞춥니다.
        -->
        <button bind:this={yesButton} class="btn btn-danger" on:click={handleYes}> 예 </button>
        <button class="btn btn-secondary" on:click={handleNo}> 아니오 </button>
      </div>
    </div>
  </div>
{/if}

<style>
  .modal-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-color: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 9999;
    /* 바깥쪽 클릭으로 닫히지 않도록 설정 */
  }

  .modal-content {
    background-color: white;
    border-radius: 12px;
    box-shadow:
      0 20px 25px -5px rgba(0, 0, 0, 0.1),
      0 10px 10px -5px rgba(0, 0, 0, 0.04);
    max-width: 400px;
    width: 90%;
    max-height: 90vh;
    overflow: hidden;
    animation: modalSlideIn 0.2s ease-out;
  }

  @keyframes modalSlideIn {
    from {
      opacity: 0;
      transform: scale(0.95) translateY(-10px);
    }
    to {
      opacity: 1;
      transform: scale(1) translateY(0);
    }
  }

  .modal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 20px 24px 16px 24px;
    border-bottom: 1px solid #e5e7eb;
  }

  .modal-title {
    font-size: 1.25rem;
    font-weight: 600;
    color: #1f2937;
    margin: 0;
  }

  .close-button {
    background: none;
    border: none;
    color: #6b7280;
    cursor: pointer;
    padding: 4px;
    border-radius: 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s;
  }

  .close-button:hover {
    background-color: #f3f4f6;
    color: #374151;
  }

  .modal-body {
    padding: 20px 24px;
  }

  .modal-message {
    font-size: 1rem;
    color: #4b5563;
    margin: 0;
    line-height: 1.5;
  }

  .modal-footer {
    display: flex;
    gap: 12px;
    padding: 16px 24px 24px 24px;
    justify-content: flex-end;
  }

  .btn {
    padding: 10px 20px;
    border-radius: 8px;
    font-size: 0.9rem;
    font-weight: 500;
    cursor: pointer;
    border: none;
    transition: all 0.2s;
    min-width: 80px;
  }

  .btn:focus {
    outline: none;
    box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.3);
  }

  .btn-danger {
    background-color: #dc2626;
    color: white;
  }

  .btn-danger:hover {
    background-color: #b91c1c;
  }

  .btn-danger:active {
    background-color: #991b1b;
  }

  .btn-secondary {
    background-color: #6b7280;
    color: white;
  }

  .btn-secondary:hover {
    background-color: #4b5563;
  }

  .btn-secondary:active {
    background-color: #374151;
  }
</style>
