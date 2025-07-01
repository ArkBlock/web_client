<script>
  // @ts-nocheck
  import { createEventDispatcher } from "svelte";

  export let blockInfo; // 부모로부터 선택된 블록의 정보를 받음

  const dispatch = createEventDispatcher();

  function closeModal() {
    dispatch("close");
  }
</script>

<div role="presentation" class="modal-overlay" onclick={closeModal}>
  <!-- 수정전 코드: <div class="modal-content" onclick | stopPropagation> 삭제가능2-->
  <div
    role="presentation"
    class="modal-content"
    onclick={(e) => {
      e.stopPropagation();
    }}
  >
    <div class="modal-header">
      <h3>{blockInfo.title} 블록 상세 설명</h3>
      <button class="close-button" onclick={closeModal}>&times;</button>
    </div>
    <div class="modal-body">
      {#if blockInfo.details}
        <div class="detail-section">
          <h4>🔍 어떤 블록인가요?</h4>
          <p>{blockInfo.details.description}</p>
        </div>

        <div class="detail-section">
          <h4>💡 언제 사용하나요?</h4>
          <p>{blockInfo.details.usage}</p>
        </div>

        {#if blockInfo.details.parameters && blockInfo.details.parameters.length > 0}
          <div class="detail-section">
            <h4>⚙️ 주요 설정값 (매개변수)</h4>
            <ul>
              <!-- [수정] parameters 반복문에 key 추가 -->
              {#each blockInfo.details.parameters as param, i (i)}
                <li>
                  <strong>{param.name}:</strong>
                  <span>{param.explanation}</span>
                </li>
              {/each}
            </ul>
          </div>
        {/if}
      {:else}
        <p>이 블록에 대한 상세 설명이 아직 준비되지 않았습니다.</p>
      {/if}
    </div>
  </div>
</div>

<style>
  .modal-overlay {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background-color: rgba(0, 0, 0, 0.6);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 2000;
  }
  .modal-content {
    background: white;
    border-radius: 12px;
    box-shadow: 0 5px 15px rgba(0, 0, 0, 0.3);
    width: 90%;
    max-width: 500px;
    max-height: 80vh;
    display: flex;
    flex-direction: column;
  }
  .modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 1px solid #eee;
    padding: 15px 20px;
  }
  .modal-header h3 {
    margin: 0;
    font-size: 1.4em;
    color: #2c3e50;
  }
  .close-button {
    background: none;
    border: none;
    font-size: 2em;
    cursor: pointer;
    color: #888;
  }
  .modal-body {
    padding: 20px;
    overflow-y: auto;
    flex-grow: 1;
  }
  .detail-section {
    margin-bottom: 20px;
  }
  .detail-section h4 {
    margin-top: 0;
    margin-bottom: 8px;
    color: #34495e;
    border-left: 4px solid #3498db;
    padding-left: 8px;
  }
  .detail-section p {
    margin: 0;
    line-height: 1.6;
    color: #555;
  }
  .detail-section ul {
    list-style-type: none;
    padding: 0;
    margin: 0;
  }
  .detail-section li {
    background: #f8f9fa;
    padding: 10px;
    border-radius: 6px;
    margin-bottom: 8px;
  }
  .detail-section li strong {
    color: #2980b9;
    display: block;
    margin-bottom: 4px;
  }
</style>
