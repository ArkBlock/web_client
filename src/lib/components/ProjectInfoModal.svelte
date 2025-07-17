<script>
  //@ts-nocheck
  import { createEventDispatcher, onMount } from "svelte";
  import { X, Save } from "@lucide/svelte";

  export let project = null;
  const dispatch = createEventDispatcher();

  let projectName = "";
  let projectDescription = "";
  let saveBtn;

  // 모달이 열리면 프로젝트 정보로 초기화
  onMount(() => {
    if (project) {
      projectName = project.data?.metadata?.name || project.name || "";
      projectDescription = project.data?.metadata?.description || project.description || "";
    }
    // 저장 버튼에 포커스
    setTimeout(() => saveBtn?.focus(), 100);
  });

  // 저장 버튼 클릭
  function handleSave() {
    if (!projectName.trim()) {
      alert("프로젝트 이름을 입력해주세요.");
      return;
    }

    dispatch("save", {
      name: projectName.trim(),
      description: projectDescription.trim()
    });
  }

  // 엔터 키로 저장, ESC로 취소
  function handleKeydown(event) {
    if (event.key === "Enter") {
      handleSave();
    }
    if (event.key === "Escape") {
      dispatch("cancel");
    }
  }

  // 취소 버튼 클릭
  function handleCancel() {
    dispatch("cancel");
  }
</script>

<div class="modal-backdrop" role="presentation">
  <div
    class="modal-content"
    role="dialog"
    aria-modal="true"
    tabindex="0"
    on:keydown={handleKeydown}
    on:click|stopPropagation
  >
    <div class="modal-header">
      <h2 class="modal-title">프로젝트 정보 수정</h2>
      <button class="close-btn" on:click={handleCancel} title="닫기">
        <X size={20} />
      </button>
    </div>

    <div class="modal-body">
      <div class="form-group">
        <label for="project-name" class="form-label">프로젝트 이름</label>
        <input
          id="project-name"
          bind:value={projectName}
          type="text"
          class="form-input"
          placeholder="프로젝트 이름을 입력하세요"
          maxlength="50"
        />
        <div class="char-count">{projectName.length}/50</div>
      </div>

      <div class="form-group">
        <label for="project-description" class="form-label">프로젝트 설명</label>
        <textarea
          id="project-description"
          bind:value={projectDescription}
          class="form-textarea"
          placeholder="프로젝트에 대한 설명을 입력하세요"
          rows="4"
          maxlength="500"
        ></textarea>
        <div class="char-count">{projectDescription.length}/500</div>
      </div>
    </div>

    <div class="modal-footer">
      <button class="btn-cancel" on:click={handleCancel}>취소</button>
      <button class="btn-save" bind:this={saveBtn} on:click={handleSave}>
        <Save size={16} />
        저장
      </button>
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
    background: rgba(0, 0, 0, 0.3);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 9999;
    backdrop-filter: blur(2px);
  }

  .modal-content {
    background: #fff;
    border-radius: 12px;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
    min-width: 400px;
    max-width: 90vw;
    max-height: 90vh;
    overflow: hidden;
    outline: none;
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
    color: #111827;
    margin: 0;
  }

  .close-btn {
    background: none;
    border: none;
    cursor: pointer;
    padding: 4px;
    border-radius: 6px;
    color: #6b7280;
    transition: all 0.2s;
  }

  .close-btn:hover {
    background: #f3f4f6;
    color: #374151;
  }

  .modal-body {
    padding: 20px 24px;
  }

  .form-group {
    margin-bottom: 20px;
  }

  .form-group:last-child {
    margin-bottom: 0;
  }

  .form-label {
    display: block;
    font-weight: 500;
    color: #374151;
    margin-bottom: 6px;
    font-size: 0.875rem;
  }

  .form-input,
  .form-textarea {
    width: 100%;
    padding: 10px 12px;
    border: 1px solid #d1d5db;
    border-radius: 6px;
    font-size: 0.875rem;
    transition:
      border-color 0.2s,
      box-shadow 0.2s;
    font-family: inherit;
  }

  .form-input:focus,
  .form-textarea:focus {
    outline: none;
    border-color: #4a67b2;
    box-shadow: 0 0 0 3px rgba(74, 103, 178, 0.1);
  }

  .form-textarea {
    resize: vertical;
    min-height: 80px;
  }

  .char-count {
    text-align: right;
    font-size: 0.75rem;
    color: #6b7280;
    margin-top: 4px;
  }

  .modal-footer {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
    padding: 16px 24px 20px 24px;
    background: #f9fafb;
    border-top: 1px solid #e5e7eb;
  }

  .btn-cancel,
  .btn-save {
    padding: 8px 16px;
    border-radius: 6px;
    border: none;
    font-size: 0.875rem;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s;
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .btn-cancel {
    background: #f3f4f6;
    color: #374151;
  }

  .btn-cancel:hover {
    background: #e5e7eb;
  }

  .btn-save {
    background: #4a67b2;
    color: white;
  }

  .btn-save:hover {
    background: #3d5a9e;
  }

  .btn-save:active {
    transform: translateY(1px);
  }
</style>
