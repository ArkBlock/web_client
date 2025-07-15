<script>
  // @ts-nocheck
  import { createEventDispatcher } from "svelte";
  import { Lightbulb, Wand, CheckCheck } from "@lucide/svelte";

  export let blockInfo;
  export let x = 0; // x 좌표
  export let y = 0; // y 좌표

  // 화살표 위치 계산
  $: arrowPosition = x < window.innerWidth / 2 ? "left" : "right";

  const dispatch = createEventDispatcher();

  function closeModal() {
    dispatch("close");
  }
</script>

<!-- [핵심 수정] 
  - modal-overlay를 제거하고, modal-popup이 최상위 요소가 됩니다.
  - style 속성을 통해 x, y 좌표를 동적으로 설정합니다.
-->
<div class="modal-popup" style="left: {x}px; top: {y}px;" role="dialog">
  <div class="modal-header">
    <h3>{blockInfo.title} 상세 설명</h3>

    <button class="close-button" on:click={closeModal} title="닫기">&times</button>
  </div>
  <div class="modal-body">
    {#if blockInfo.details}
      <div class="detail-section">
        <h4 style="display: flex; align-items: center; gap: 8px;">
          <Wand />어떤 블록인가요?
        </h4>
        <p>{blockInfo.details.description}</p>
      </div>

      <div class="detail-section">
        <h4 style="display: flex; align-items: center; gap: 8px;">
          <Lightbulb />언제 사용하나요 ?
        </h4>
        <p>{blockInfo.details.usage}</p>
      </div>

      {#if blockInfo.details.parameters && blockInfo.details.parameters.length > 0}
        <div class="detail-section">
          <h4 style="display: flex; align-items: center; gap: 8px;">
            <CheckCheck /> 주요 설정값
          </h4>
          <ul>
            {#each blockInfo.details.parameters as param (param.name)}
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
  <!-- 말풍선 꼬리 -->
  <div class="popup-arrow" class:arrow-right={arrowPosition === "right"}></div>
</div>

<style>
  /* [핵심 수정] 스타일 전체를 팝업/말풍선 형태로 변경 */
  .modal-popup {
    position: fixed; /* 화면 전체를 기준으로 위치를 잡습니다. */
    width: 350px;
    max-width: 400px;
    background: white;
    border-radius: 12px;
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
    border: 1px solid #e0e6ed;
    z-index: 9999; /* 최상위 레이어로 설정하여 모든 요소 위에 표시 */
    display: flex;
    flex-direction: column;
    max-height: 60vh; /* 최대 높이를 줄여서 화면에 맞게 조정 */
  }

  /* 말풍선 꼬리를 만들기 위한 가상 요소 */
  .popup-arrow {
    position: absolute;
    top: 15px;
    left: -10px;
    width: 20px;
    height: 20px;
    background: white;
    border-left: 1px solid #e0e6ed;
    border-bottom: 1px solid #e0e6ed;
    transform: rotate(45deg);
    z-index: -1;
  }

  /* 오른쪽에 표시될 때 화살표 위치 조정 */
  .popup-arrow.arrow-right {
    left: auto;
    right: -10px;
    border-left: none;
    border-right: 1px solid #e0e6ed;
    border-top: 1px solid #e0e6ed;
    border-bottom: none;
    transform: rotate(45deg);
  }

  .modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 1px solid #eee;
    padding: 12px 16px;
    flex-shrink: 0;
  }
  .modal-header h3 {
    margin: 0;
    font-size: 1.2em;
    color: #2c3e50;
  }

  .close-button {
    background: none;
    border: none;
    font-size: 1.8em;
    cursor: pointer;
    color: #888;
    line-height: 1;
    padding: 0 4px;
  }
  .modal-body {
    padding: 16px;
    overflow-y: auto;
    flex-grow: 1;
  }
  .detail-section {
    margin-bottom: 18px;
  }
  .detail-section:last-child {
    margin-bottom: 0;
  }
  .detail-section h4 {
    margin-top: 0;
    margin-bottom: 8px;
    color: #34495e;
    border-left: 4px solid #3498db;
    padding-left: 10px;
    font-size: 1em;
  }
  .detail-section p {
    margin: 0;
    line-height: 1.6;
    color: #555;
    font-size: 0.95em;
  }
  .detail-section ul {
    list-style-type: none;
    padding: 0;
    margin: 0;
  }
  .detail-section li {
    background: #f8f9fa;
    padding: 10px 12px;
    border-radius: 6px;
    margin-bottom: 8px;
    font-size: 0.9em;
  }
  .detail-section li strong {
    color: #2980b9;
    display: block;
    margin-bottom: 4px;
  }
</style>
