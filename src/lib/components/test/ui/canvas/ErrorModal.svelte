<script>
  // @ts-nocheck
  import { createEventDispatcher } from "svelte";
  import { AlertTriangle } from "lucide-svelte"; // 시각적 강조를 위한 아이콘

  export let messages = [];
  const dispatch = createEventDispatcher();

  function closeModal() {
    dispatch("close");
  }
</script>

<!-- [핵심 수정] 배경 클릭 시 닫히지 않도록 on:click 이벤트 제거 -->
<div class="modal-overlay">
  <div class="modal-content" role="presentation" on:click|stopPropagation>
    <div class="modal-header">
      <div class="header-title">
        <AlertTriangle size={22} class="danger-icon" />
        <h3>오류 로그</h3>
      </div>
      <!-- [핵심 수정] 이제 이 버튼이 모달을 닫는 유일한 방법입니다. -->
      <button class="close-button" on:click={closeModal} title="닫기">&times;</button>
    </div>

    <div class="modal-body">
      {#if messages.length > 0}
        <div class="error-list">
          <!-- [디자인 개선] 각 에러를 시각적으로 구분되는 '카드'로 표시 -->
          {#each messages as msg, i (i)}
            <div class="error-item">
              <div class="error-item-header">
                <strong>에러 #{i + 1}</strong>
              </div>
              <div class="error-item-body">
                <pre>{msg}</pre>
              </div>
            </div>
          {/each}
        </div>
      {:else}
        <p class="no-errors">표시할 오류가 없습니다.</p>
      {/if}
    </div>

    <!-- [핵심 수정] "모두 지우고 닫기" 버튼이 포함된 modal-footer 영역 전체 제거 -->
  </div>
</div>

<style>
  :root {
    --danger-color: #e53e3e;
    --gray-light: #f8f9fa;
    --gray-border: #e2e8f0;
    --text-dark: #2d3748;
    --text-light: #4a5568;
  }

  .modal-overlay {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background-color: rgba(0, 0, 0, 0.65);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 2000;
  }

  .modal-content {
    background: #ffffff;
    border-radius: 12px;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
    width: 90%;
    max-width: 650px;
    max-height: 85vh;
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
    flex-shrink: 0;
  }

  .header-title {
    display: flex;
    align-items: center;
    gap: 12px;
    color: var(--danger-color);
  }

  .header-title h3 {
    margin: 0;
    font-size: 1.25rem;
    font-weight: 600;
  }

  .close-button {
    background: none;
    border: none;
    font-size: 2rem;
    cursor: pointer;
    color: #a0aec0;
    line-height: 1;
    padding: 0;
    transition: color 0.2s ease;
  }
  .close-button:hover {
    color: var(--text-dark);
  }

  .modal-body {
    background-color: var(--gray-light);
    padding: 24px;
    overflow-y: auto;
    flex-grow: 1;
  }

  .error-list {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .error-item {
    background: #ffffff;
    border: 1px solid var(--gray-border);
    border-radius: 8px;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
    overflow: hidden;
  }

  .error-item-header {
    padding: 10px 16px;
    border-bottom: 1px solid var(--gray-border);
    background-color: #ffffff;
  }
  .error-item-header strong {
    font-weight: 600;
    color: var(--text-dark);
  }

  .error-item-body {
    padding: 16px;
    font-size: 0.9rem;
  }
  .error-item-body pre {
    margin: 0;
    font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
    color: var(--text-light);
    white-space: pre-wrap;
    word-break: break-word;
  }

  .no-errors {
    text-align: center;
    color: #718096;
    padding: 40px 0;
  }
</style>
