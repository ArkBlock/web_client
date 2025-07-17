<script>
  // @ts-nocheck
  import { createEventDispatcher, onMount } from "svelte";
  import { X } from "@lucide/svelte";

  export let epochs = 50;
  export let batchSize = 32;

  const dispatch = createEventDispatcher();

  // 내부 상태 관리를 위한 변수
  let localEpochs = epochs;
  let localBatchSize = batchSize;

  function handleSave() {
    // 부모에게 변경된 값을 전달
    dispatch("save", {
      epochs: Number(localEpochs),
      batchSize: Number(localBatchSize)
    });
  }

  function handleClose() {
    dispatch("close");
  }

  // Esc 키를 누르면 모달이 닫히도록 설정
  function handleKeydown(e) {
    if (e.key === "Escape") {
      handleClose();
    }
  }

  // 숫자 이외의 문자 입력 방지
  function onlyNumber(e) {
    if (e.key === "e" || e.key === "E" || e.key === "." || e.key === "-" || e.key === "+") {
      e.preventDefault();
    }
  }

  onMount(() => {
    // 컴포넌트가 마운트될 때 이벤트 리스너 추가
    window.addEventListener("keydown", handleKeydown);
    return () => {
      // 컴포넌트가 파괴될 때 이벤트 리스너 제거
      window.removeEventListener("keydown", handleKeydown);
    };
  });
</script>

<div class="modal-backdrop" role="presentation">
  <div class="modal-content" role="presentation" on:click|stopPropagation>
    <div class="modal-header">
      <h3>학습 설정</h3>
      <button class="close-button" on:click={handleClose} title="닫기"><X size={24} /></button>
    </div>

    <div class="modal-body">
      <div class="form-group">
        <label for="epochs-input">에포크 (Epochs)</label>
        <input
          type="number"
          id="epochs-input"
          bind:value={localEpochs}
          min="1"
          step="1"
          class="form-control"
          on:keydown={onlyNumber}
        />
        <p class="description">전체 데이터셋을 몇 번 반복하여 학습할지 설정합니다.</p>
      </div>
      <div class="form-group">
        <label for="batchsize-input">배치 사이즈 (Batch Size)</label>
        <input
          type="number"
          id="batchsize-input"
          bind:value={localBatchSize}
          min="1"
          step="1"
          class="form-control"
          on:keydown={onlyNumber}
        />
        <p class="description">한 번의 학습 단계(iteration)에서 사용할 데이터의 개수입니다.</p>
      </div>
    </div>

    <div class="modal-footer">
      <button class="btn btn-secondary" on:click={handleClose}>취소</button>
      <button class="btn btn-primary" on:click={handleSave}>저장</button>
    </div>
  </div>
</div>

<style>
  :root {
    --primary-color: #3498db;
    --gray-border: #e2e8f0;
    --text-dark: #2d3748;
    --text-light: #4a5568;
  }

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
    z-index: 2500;
  }

  .modal-content {
    background: white;
    border-radius: 12px;
    box-shadow: 0 8px 25px rgba(0, 0, 0, 0.2);
    width: 90%;
    max-width: 450px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 16px 24px;
    border-bottom: 1px solid var(--gray-border);
  }

  .modal-header h3 {
    margin: 0;
    font-size: 1.25rem;
    font-weight: 600;
    color: var(--text-dark);
  }

  .close-button {
    background: none;
    border: none;
    cursor: pointer;
    color: #a0aec0;
    padding: 4px;
    line-height: 1;
    transition: color 0.2s;
  }
  .close-button:hover {
    color: var(--text-dark);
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
    font-weight: 600;
    color: var(--text-dark);
    margin-bottom: 8px;
    font-size: 0.95rem;
  }

  .form-control {
    padding: 10px 12px;
    border: 1px solid #ced4da;
    border-radius: 6px;
    font-size: 1rem;
    transition:
      border-color 0.2s,
      box-shadow 0.2s;
  }

  .form-control:focus {
    outline: none;
    border-color: var(--primary-color);
    box-shadow: 0 0 0 3px rgba(52, 152, 219, 0.2);
  }

  .description {
    font-size: 0.85rem;
    color: var(--text-light);
    margin: 8px 0 0 0;
  }

  .modal-footer {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
    padding: 16px 24px;
    border-top: 1px solid var(--gray-border);
    background-color: #f8f9fa;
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
    background-color: var(--primary-color);
    color: white;
  }
  .btn-primary:hover {
    background-color: #2980b9;
  }

  .btn-secondary {
    background-color: #e9ecef;
    color: var(--text-dark);
    border: 1px solid #dee2e6;
  }
  .btn-secondary:hover {
    background-color: #dee2e6;
  }
</style>
