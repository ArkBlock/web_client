<script>
  // @ts-nocheck

  let activeCategoryKey = "layer";

  // [핵심 수정] 제공된 파일 내용을 바탕으로 각 블록의 데이터 템플릿 정의
  const sidebarCategories = {
    layer: {
      name: "레이어 블록",
      blocks: [
        {
          type: "Conv_2d",
          title: "Conv_2d",
          desc: "합성곱 함수",
          category: "layer",
          // conv_2djeongbo.txt 에서 추출
          apiDataTemplate: {
            type: "conv_2d",
            options: { filters: 32, kernel_size: [3, 3], activation: "relu" }
          }
        },
        {
          type: "Max_pooling_2d",
          title: "Max_pooling_2d",
          desc: "영역별 최댓값 추출",
          category: "layer",
          // maxpoolingjeongbo.txt 에서 추출
          apiDataTemplate: {
            type: "max_pooling_2d",
            options: { pool_size: [2, 2] }
          }
        },
        {
          type: "Flatten",
          title: "Flatten",
          desc: "1차원 데이터로 변경",
          category: "layer",
          // flattenjeongbo.txt 에서 추출
          apiDataTemplate: {
            type: "flatten",
            options: {}
          }
        },
        {
          type: "Dense",
          title: "Dense",
          desc: "신경망 계층",
          category: "layer",
          // densejeongbo.txt 에서 추출
          apiDataTemplate: {
            type: "dense",
            options: { units: 10, activation: "softmax" }
          }
        }
      ]
    },
    parameter: {
      name: "매개변수 블록",
      blocks: [
        { type: "Relu", title: "Relu", desc: "음수 제거", category: "parameter" },
        { type: "Softmax", title: "Softmax", desc: "전체 합 1로 변환", category: "parameter" }
      ]
    }
  };

  function handleDragStart(e, blockInfo) {
    e.dataTransfer.setData("application/json", JSON.stringify(blockInfo));
  }
</script>

<aside
  style="width:200px; background:#f5f6fa; border-right:1px solid #e1e1e1; padding:16px; display: flex; flex-direction: column;"
>
  <h3 style="margin-top:0; margin-bottom:15px;">지울까말까지울까말까</h3>

  <div style="display: flex; flex-direction: column; gap: 10px; margin-bottom: 20px;">
    {#each Object.entries(sidebarCategories) as [key, category] (key)}
      <button
        class="category-button"
        class:active={activeCategoryKey === key}
        on:click={() => (activeCategoryKey = key)}
      >
        {category.name}
      </button>
    {/each}
  </div>
  <div class="block-list-container" style="flex-grow: 1; overflow-y: auto;">
    {#if activeCategoryKey && sidebarCategories[activeCategoryKey]}
      {#each sidebarCategories[activeCategoryKey].blocks as b (b)}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div class="block-template" draggable="true" on:dragstart={(e) => handleDragStart(e, b)}>
          <div style="font-weight:bold;">{b.title}</div>
          <div style="font-size:0.9em; color:#888;">{b.desc}</div>
        </div>
      {/each}
    {:else}
      <p style="text-align: center; color: #777;">카테고리를 선택해주세요.</p>
    {/if}
  </div>
</aside>

<style>
  .category-button {
    padding: 12px 15px;
    border: 1px solid #d1d8e0;
    border-radius: 8px;
    background: #e9ecef;
    cursor: pointer;
    font-size: 1em;
    font-weight: bold;
    color: #495057;
    transition:
      background 0.2s,
      color 0.2s,
      border-color 0.2s;
    text-align: left;
  }
  .category-button.active {
    background: #2980b9;
    color: white;
    border-color: #2980b9;
  }
  .category-button:hover:not(.active) {
    background: #cfe2f3;
  }
  .block-template {
    background: #fff;
    border: 1px solid #d1d8e0;
    border-radius: 8px;
    padding: 12px;
    margin-bottom: 12px;
    cursor: grab;
    transition: box-shadow 0.2s;
  }
  .block-template:hover {
    box-shadow: 0 2px 8px rgba(44, 62, 80, 0.1);
  }
</style>
