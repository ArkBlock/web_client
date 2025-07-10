<script>
  //@ts-nocheck
  import { createEventDispatcher, onMount } from "svelte";
  import { X } from "@lucide/svelte";

  const dispatch = createEventDispatcher();

  let projectName = "";
  let projectDescription = "";

  // 입력창에 포커스 자동 설정
  let nameInput;

  onMount(() => {
    nameInput?.focus();
  });

  function handleSave() {
    if (!projectName.trim()) {
      alert("프로젝트 이름을 입력하세요.");
      return;
    }
    dispatch("save", {
      name: projectName,
      description: projectDescription
    });
  }

  function handleClose() {
    dispatch("close");
  }

  function handleKeydown(e) {
    if (e.key === "Escape") handleClose();
    if (e.key === "Enter" && document.activeElement === nameInput) {
      handleSave();
    }
  }
</script>

<svelte:window on:keydown={handleKeydown} />

<div class="modal-backdrop" role="presentation" on:click={handleClose}>
  <div
    class="modal-content"
    role="dialog"
    aria-modal="true"
    tabindex="0"
    on:click|stopPropagation
    on:keydown={handleKeydown}
  >
    <div class="modal-header">
      <h3>프로젝트 저장</h3>
      <button class="close-button" on:click={handleClose} title="닫기" type="button">
        <X size={24} />
      </button>
    </div>
    <div class="modal-body">
      <div class="form-group">
        <label for="project-name">프로젝트 이름 <span class="required">*</span></label>
        <input
          id="project-name"
          type="text"
          bind:value={projectName}
          placeholder="예: 나의 AI 프로젝트"
          bind:this={nameInput}
          autocomplete="off"
        />
      </div>
      <div class="form-group">
        <label for="project-description">설명</label>
        <textarea
          id="project-description"
          bind:value={projectDescription}
          rows="3"
          placeholder="프로젝트에 대한 설명을 입력하세요."
        ></textarea>
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn-cancel" on:click={handleClose} type="button">취소</button>
      <button class="btn-save" on:click={handleSave} type="button">저장</button>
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
    background: rgba(0, 0, 0, 0.4);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 9999;
  }
  .modal-content {
    background: #fff;
    border-radius: 12px;
    box-shadow: 0 4px 32px rgba(0, 0, 0, 0.18);
    min-width: 540px;
    max-width: 950px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    outline: none;
  }
  .modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 22px 32px 14px 32px;
    border-bottom: 1px solid #e0e0e0;
  }
  .modal-header h3 {
    margin: 0;
    font-size: 1.22rem;
    font-weight: 600;
  }
  .close-button {
    background: none;
    border: none;
    cursor: pointer;
    color: #888;
    padding: 4px;
  }
  .modal-body {
    padding: 32px 38px;
    display: flex;
    flex-direction: column;
    gap: 26px;
  }
  .form-group {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .form-group label {
    font-weight: 500;
    font-size: 1.08rem;
  }
  .form-group .required {
    color: #e74c3c;
    font-size: 1rem;
    margin-left: 4px;
    vertical-align: middle;
  }
  .form-group input,
  .form-group textarea {
    border: 1px solid #ccc;
    border-radius: 6px;
    padding: 13px 14px;
    font-size: 1.12rem;
    font-family: inherit;
  }
  .modal-footer {
    display: flex;
    justify-content: flex-end;
    gap: 18px;
    padding: 18px 38px;
    background: #f8f9fa;
    border-top: 1px solid #eee;
    border-bottom-left-radius: 12px;
    border-bottom-right-radius: 12px;
  }
  .btn-cancel,
  .btn-save {
    padding: 11px 28px;
    border-radius: 7px;
    border: none;
    font-size: 1.12rem;
    cursor: pointer;
    font-weight: 600;
  }
  .btn-cancel {
    background: #e5e7eb;
    color: #333;
  }
  .btn-save {
    background: #4a67b2;
    color: #fff;
  }
  .btn-save:hover {
    background: #3a5296;
  }
</style>
