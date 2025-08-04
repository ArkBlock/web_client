<script>
  // @ts-nocheck
  import { createEventDispatcher, onMount, onDestroy, afterUpdate } from "svelte";
  import { Lightbulb, Wand, CheckCheck } from "@lucide/svelte";
  import mnistImage from "$lib/assets/images/datasets/mnist_1.png";
  import cifar10Image from "$lib/assets/images/datasets/cifar_10_1.png";
  import cifar100Image from "$lib/assets/images/datasets/cifar_100_1.jpg";
  import fashionMnistImage from "$lib/assets/images/datasets/fashion_mnist_1.png";

  export let blockInfo;
  export let x = 0; // x 좌표
  export let y = 0; // y 좌표
  export let modalDivRef = null;
  export let categoryColor = "#2980b9"; // 기본 파랑, 부모에서 전달받음
  let modalDivEl;

  // 각 데이터셋 블록인지 확인하는 함수들
  function isMnistBlock() {
    return blockInfo.title === "MNIST";
  }

  function isCifar10Block() {
    return blockInfo.title === "CIFAR10";
  }

  function isCifar100Block() {
    return blockInfo.title === "CIFAR100";
  }

  function isFashionMnistBlock() {
    return blockInfo.title === "Fashion_MNIST";
  }

  // 현재 블록에 해당하는 이미지를 반환하는 함수
  function getDatasetImage() {
    if (isMnistBlock()) return mnistImage;
    if (isCifar10Block()) return cifar10Image;
    if (isCifar100Block()) return cifar100Image;
    if (isFashionMnistBlock()) return fashionMnistImage;
    return null;
  }

  onMount(() => {
    if (modalDivRef) modalDivRef(modalDivEl);
    adjustModalPosition();
  });
  afterUpdate(() => {
    adjustModalPosition();
  });
  onDestroy(() => {
    if (modalDivRef) modalDivRef(null);
  });

  const dispatch = createEventDispatcher();

  function closeModal() {
    dispatch("close");
  }

  function adjustModalPosition() {
    if (!modalDivEl) return;
    const rect = modalDivEl.getBoundingClientRect();
    let newTop = y;
    let newLeft = x;
    // 세로(아래) 오버플로우 방지: max-height을 동적으로 조정
    const availableHeight = window.innerHeight - newTop - 20;
    modalDivEl.style.maxHeight = availableHeight + "px";
    // 가로(오른쪽) 오버플로우 방지
    if (rect.right > window.innerWidth) {
      newLeft = Math.max(0, window.innerWidth - rect.width - 10);
    }
    // 가로(왼쪽) 오버플로우 방지
    if (newLeft < 0) newLeft = 0;
    modalDivEl.style.top = `${newTop}px`;
    modalDivEl.style.left = `${newLeft}px`;
  }
</script>

<!-- [핵심 수정] 
  - modal-overlay를 제거하고, modal-popup이 최상위 요소가 됩니다.
  - style 속성을 통해 x, y 좌표를 동적으로 설정합니다.
-->
<div
  class="modal-popup bg-muted"
  style="left: {x}px; top: {y}px;"
  role="dialog"
  bind:this={modalDivEl}
>
  <div class="modal-header">
    <h3>{blockInfo.title} 상세 설명</h3>

    <button class="close-button" on:click={closeModal} title="닫기">&times</button>
  </div>
  <div class="modal-body">
    {#if blockInfo.details}
      <!-- 데이터셋 블록일 때 이미지 표시 -->
      {#if getDatasetImage()}
        <div class="dataset-image-section">
          <img
            src={getDatasetImage()}
            alt="{blockInfo.title} 데이터셋 예시"
            class="dataset-image"
          />
        </div>
      {/if}

      <div
        class="detail-section"
        style="border-left: 4px solid {categoryColor}; background: {categoryColor}10;"
      >
        <h4 style="display: flex; align-items: center; gap: 8px; dark:">
          <Wand />어떤 블록인가요?
        </h4>
        <p>{blockInfo.details.description}</p>
      </div>

      <div
        class="detail-section"
        style="border-left: 4px solid {categoryColor}; background: {categoryColor}10;"
      >
        <h4 style="display: flex; align-items: center; gap: 8px; color: #222;">
          <Lightbulb />언제 사용하나요 ?
        </h4>
        <p>{blockInfo.details.usage}</p>
      </div>

      {#if blockInfo.details.parameters && blockInfo.details.parameters.length > 0}
        <div
          class="detail-section"
          style="border-left: 4px solid {categoryColor}; background: {categoryColor}10;"
        >
          <h4 style="display: flex; align-items: center; gap: 8px; color: #222;">
            <CheckCheck /> 주요 설정값
          </h4>
          <ul>
            {#each blockInfo.details.parameters as param (param.name)}
              <li>
                <strong style="color: #222">{param.name}:</strong>
                <span>{param.explanation}</span>
              </li>
            {/each}
          </ul>
        </div>
      {/if}
    {:else}
      <div
        class="detail-section"
        style="border-left: 4px solid {categoryColor}; background: {categoryColor}10;"
      >
        <h4 style="display: flex; align-items: center; gap: 8px; color: #222;">
          <Wand />어떤 레이어인가요?
        </h4>
        <p>내 맘대로 만든 레이어다.</p>
      </div>
      <div
        class="detail-section"
        style="border-left: 4px solid {categoryColor}; background: {categoryColor}10;"
      >
        <h4 style="display: flex; align-items: center; gap: 8px; color: #222;">
          <Lightbulb />언제 사용하나요 ?
        </h4>
        <p>심심하면 그냥 써본다.</p>
      </div>
      <div
        class="detail-section"
        style="border-left: 4px solid {categoryColor}; background: {categoryColor}10;"
      >
        <h4 style="display: flex; align-items: center; gap: 8px; color: #222;">
          <CheckCheck /> 주요 설정값
        </h4>
        <ul>
          <li>
            <strong style="color: #222">설정 없음</strong>
            <span>설정은 내가 다 해놨다.</span>
          </li>
        </ul>
      </div>
    {/if}
  </div>
</div>

<style>
  .modal-popup {
    position: fixed;
    width: 350px;
    max-width: 400px;
    border-radius: 12px;
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
    border: 1px solid var(--border);
    z-index: 9999;
    display: flex;
    flex-direction: column;
    /* max-height: 60vh;  <= 이 부분을 주석처리 */
  }

  .modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 1px solid var(--border);
    padding: 12px 16px;
    flex-shrink: 0;
  }
  .modal-header h3 {
    margin: 0;
    font-size: 1.2em;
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
    color: #222;
    /* border-left: 4px solid var(--primary); */
    padding-left: 10px;
    font-size: 1em;
  }
  .detail-section p {
    margin: 0;
    line-height: 1.6;
    font-size: 0.95em;
  }
  .detail-section ul {
    list-style-type: none;
    padding: 0;
    margin: 0;
  }
  .detail-section li {
    background: var(--input);
    padding: 10px 12px;
    border-radius: 6px;
    margin-bottom: 8px;
    font-size: 0.9em;
  }
  .detail-section li strong {
    color: #222;
    display: block;
    margin-bottom: 4px;
  }

  .dataset-image-section {
    margin-bottom: 16px;
    text-align: center;
  }

  .dataset-image {
    max-width: 100%;
    height: auto;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  }
</style>
