<script>
  //@ts-nocheck
  import { createEventDispatcher } from "svelte";
  import { X } from "@lucide/svelte";

  const dispatch = createEventDispatcher();

  let projectName = "";
  let projectDescription = "";
  let isCreating = false;
  let projectNameInput;

  async function handleCreate() {
    // 프로젝트 이름이 비어있는지 확인
    if (!projectName.trim()) {
      alert("프로젝트 명을 입력해주세요.");
      return;
    }

    isCreating = true;

    try {
      // 부모 컴포넌트로 'create' 이벤트를 보내며 입력된 데이터를 전달
      dispatch("create", {
        name: projectName.trim(),
        description: projectDescription.trim()
      });
    } catch (error) {
      console.error("프로젝트 생성 오류:", error);
      alert("프로젝트 생성 중 오류가 발생했습니다.");
    } finally {
      isCreating = false;
    }
  }

  function handleClose() {
    dispatch("close");
  }

  // ESC 키를 누르면 모달이 닫히도록 설정
  function handleKeydown(e) {
    if (e.key === "Escape") {
      handleClose();
    }
  }

  $: if (projectNameInput) projectNameInput.focus();

  function handleInputKeydown(e) {
    if (e.key === "Enter") {
      handleCreate();
    }
  }
</script>

<svelte:window on:keydown={handleKeydown} />

<!-- 모달 배경 -->
<div class="modal-backdrop" role="presentation">
  <!-- 모달 컨텐츠 -->
  <div class="modal-content" role="presentation" on:click|stopPropagation>
    <div class="modal-header">
      <h3>프로젝트 정보 입력</h3>
      <button class="close-button" on:click={handleClose} title="닫기"><X size={24} /></button>
    </div>

    <div class="modal-body">
      <div class="form-group">
        <label for="project-name">프로젝트 명</label>
        <input
          type="text"
          id="project-name"
          bind:this={projectNameInput}
          bind:value={projectName}
          placeholder="예: 나의 첫 AI 모델"
          on:keydown={handleInputKeydown}
        />
      </div>
      <div class="form-group">
        <label for="project-description">프로젝트 설명</label>
        <textarea
          id="project-description"
          bind:value={projectDescription}
          rows="4"
          placeholder="예: MNIST 손글씨를 분류하는 CNN 모델입니다."
        ></textarea>
      </div>
    </div>

    <div class="modal-footer">
      <button class="btn btn-secondary" on:click={handleClose} disabled={isCreating}>취소</button>
      <button class="btn btn-primary" on:click={handleCreate} disabled={isCreating}>
        {#if isCreating}
          생성 중...
        {:else}
          만들기
        {/if}
      </button>
    </div>
  </div>
</div>

<style>
  .modal-backdrop {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background-color: rgba(0, 0, 0, 0.6);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 5000;
  }

  .modal-content {
    background: white;
    border-radius: 8px;
    box-shadow: 0 5px 15px rgba(0, 0, 0, 0.3);
    width: 90%;
    max-width: 500px;
    display: flex;
    flex-direction: column;
    color: var(--text-primary, #333);
  }

  .modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 16px 24px;
    border-bottom: 1px solid #e0e0e0;
  }

  .modal-header h3 {
    margin: 0;
    font-size: 1.125rem;
    font-weight: 600;
  }

  .close-button {
    background: none;
    border: none;
    cursor: pointer;
    color: #888;
    padding: 4px;
    line-height: 1;
  }

  .modal-body {
    padding: 24px;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }

  .form-group {
    display: flex;
    flex-direction: column;
  }

  .form-group label {
    font-weight: 500;
    margin-bottom: 8px;
    font-size: 0.9rem;
  }

  .form-group input,
  .form-group textarea {
    padding: 10px;
    border: 1px solid #ccc;
    border-radius: 4px;
    font-size: 1rem;
    font-family: inherit;
  }

  .form-group textarea {
    resize: vertical;
    min-height: 80px;
  }

  .modal-footer {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
    padding: 16px 24px;
    border-top: 1px solid #e0e0e0;
    background-color: #f7f8fc;
    border-radius: 8px;
  }

  .btn {
    padding: 10px 20px;
    border: none;
    border-radius: 6px;
    font-size: 1rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s;
  }

  .btn-primary {
    background-color: var(--accent-color, #4a67b2);
    color: white;
  }
  .btn-primary:hover:not(:disabled) {
    opacity: 0.9;
  }

  .btn-secondary {
    background-color: #e9ecef;
    color: #495057;
    border: 1px solid #dee2e6;
  }
  .btn-secondary:hover:not(:disabled) {
    background-color: #dee2e6;
  }

  .btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
</style>
