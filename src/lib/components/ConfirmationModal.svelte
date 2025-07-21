<script>
  //@ts-nocheck
  import { createEventDispatcher, onMount } from "svelte";
  export let title = "정말 삭제하시겠습니까?";
  export let message = "이 작업은 되돌릴 수 없습니다.";
  const dispatch = createEventDispatcher();

  let confirmBtn;
  let cancelBtn;
  let isProcessing = false;

  // 모달이 열리면 "예" 버튼에 포커스
  onMount(() => {
    confirmBtn?.focus();
  });

  function handleConfirm() {
    if (isProcessing) return;
    isProcessing = true;
    dispatch("confirm");
  }

  // 엔터/스페이스 키로 "예" 버튼 동작, ESC로 취소
  function handleKeydown(event) {
    if (event.key === "Enter" || event.key === " ") {
      handleConfirm(); //dispatch("confirm");
    }
    if (event.key === "Escape") {
      dispatch("cancel");
    }
  }
</script>

<div class="modal-backdrop" role="presentation">
  <div
    class="modal-content fixed-size"
    role="dialog"
    aria-modal="true"
    tabindex="0"
    on:keydown={handleKeydown}
    on:click|stopPropagation
  >
    <button class="modal-x" aria-label="닫기" on:click={() => dispatch("cancel")}>×</button>
    <div class="modal-body">
      <div class="modal-title">{title}</div>
      <div class="modal-message">{message}</div>
    </div>
    <div class="modal-footer">
      <button
        class="btn-confirm"
        bind:this={confirmBtn}
        on:click={handleConfirm}
        disabled={isProcessing}>예</button
      >
      <button
        class="btn-cancel"
        bind:this={cancelBtn}
        on:click={() => dispatch("cancel")}
        disabled={isProcessing}>아니오</button
      >
    </div>
  </div>
</div>

<style>
  .modal-backdrop {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    background: rgba(0, 0, 0, 0.2);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 9999;
  }
  .modal-content {
    background: #fff;
    border-radius: 8px;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
    min-width: 280px;
    max-width: 90vw;
    overflow: hidden;
    outline: none;
    position: relative;
  }
  .modal-content.fixed-size {
    min-width: 360px;
    max-width: 360px;
    width: 360px;
  }
  .modal-x {
    position: absolute;
    top: 10px;
    right: 10px;
    background: none;
    border: none;
    font-size: 1.4rem;
    color: #888;
    cursor: pointer;
    z-index: 1;
    padding: 0 6px;
    line-height: 1;
    border-radius: 50%;
    transition: background 0.2s;
  }
  .modal-x:hover {
    background: #f0f0f0;
    color: #222;
  }
  .modal-body {
    padding: 24px 24px 12px 24px;
  }
  .modal-title {
    font-weight: bold;
    font-size: 1.1rem;
    margin-bottom: 8px;
  }
  .modal-message {
    color: #555;
    font-size: 0.95rem;
  }
  .modal-footer {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
    padding: 12px 24px 16px 24px;
    background: #f8f9fa;
    border-top: 1px solid #eee;
    border-bottom-left-radius: 8px;
    border-bottom-right-radius: 8px;
  }
  .btn-confirm {
    padding: 7px 24px;
    border-radius: 6px;
    border: none;
    font-size: 0.96rem;
    cursor: pointer;
    background: var(--accent-color, #4a67b2);
    color: #fff;
    font-weight: 500;
    transition: background 0.2s;
  }
  .btn-confirm:hover {
    background: #1e40af;
  }
  .btn-cancel {
    padding: 7px 24px;
    border-radius: 6px;
    border: none;
    font-size: 0.96rem;
    cursor: pointer;
    background: #e5e7eb;
    color: #222;
    font-weight: 500;
    transition: background 0.2s;
  }
  .btn-cancel:hover {
    background: #cbd5e1;
  }
</style>
