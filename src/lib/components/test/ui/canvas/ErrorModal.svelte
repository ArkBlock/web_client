<script>
  // @ts-nocheck
  import { createEventDispatcher } from "svelte";

  export let messages = []; // 부모로부터 에러 메시지 배열을 받음

  const dispatch = createEventDispatcher();

  function closeModal() {
    dispatch("close"); // 부모에게 'close' 이벤트를 보냄 (에러 클리어용)
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<div class="modal-overlay" on:click={closeModal}>
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <div class="modal-content" on:click|stopPropagation>
    <div class="modal-header">
      <h3>오류 로그</h3>
      <button class="close-button" on:click={closeModal}>&times;</button>
    </div>
    <div class="modal-body">
      {#if messages.length > 0}
        <ul>
          <!-- [수정] messages 반복문에 key 추가 -->
          {#each messages as msg, i (i)}
            <li>
              <strong>에러 #{i + 1}:</strong>
              <pre>{msg}</pre>
            </li>
          {/each}
        </ul>
      {:else}
        <p>표시할 오류가 없습니다.</p>
      {/if}
    </div>
    <div class="modal-footer">
      <button class="clear-button" on:click={closeModal}>모두 지우고 닫기</button>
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
    max-width: 600px;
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
    color: #c0392b;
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
