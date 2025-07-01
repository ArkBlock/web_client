<script>
  // @ts-nocheck
  import BlockDetailModal from "$lib/components/test/ui/BlockDetailModal.svelte";

  let activeCategoryKey = "layer";
  let showDetailModal = false;
  let detailedBlockInfo = null;

  const sidebarCategories = {
    layer: {
      name: "레이어 블록",
      blocks: [
        {
          type: "Input",
          title: "Input_Layer",
          desc: "모델의 시작점",
          category: "layer",
          apiDataTemplate: {
            type: "input_layer",
            options: [{ key: "shape", label: "Shape", value: "28, 28, 1", type: "text" }]
          },
          details: {
            description:
              "딥러닝 모델에 데이터를 넣어주는 '입구'입니다. 어떤 모양의 데이터가 들어올지 모델에게 알려주는 역할을 합니다.",
            usage:
              "모든 모델의 가장 처음에 단 한 번만 사용합니다. 예를 들어, 28x28 크기의 흑백 이미지를 학습시킨다면 여기에 그 정보(shape)를 입력합니다.",
            parameters: [
              {
                name: "shape",
                explanation: "입력될 데이터의 모양입니다. (예: [가로, 세로, 채널 수])"
              }
            ]
          }
        },
        {
          type: "Conv_2d",
          title: "Conv_2d",
          desc: "합성곱 함수",
          category: "layer",
          apiDataTemplate: {
            type: "conv_2d",
            options: [
              { key: "filters", label: "Filters", value: 32, type: "number" },
              { key: "kernel_size", label: "Kernel Size", value: "3, 3", type: "text" },
              {
                key: "activation",
                label: "Activation",
                value: "relu",
                type: "select",
                choices: ["relu", "sigmoid", "tanh"]
              }
            ]
          },
          details: {
            description:
              "이미지에서 특징(무늬, 윤곽선, 질감 등)을 찾아내는 '특징 돋보기' 역할을 합니다.",
            usage:
              "주로 이미지 인식 모델의 앞부분에서 사용되어, 이미지의 중요한 시각적 정보를 추출합니다.",
            parameters: [
              {
                name: "filters",
                explanation:
                  "사용할 '돋보기'의 종류(개수)입니다. 숫자가 클수록 더 다양하고 복잡한 특징을 학습합니다."
              },
              {
                name: "kernel_size",
                explanation: "돋보기의 크기입니다. [3, 3]은 3x3 픽셀 크기의 돋보기를 의미합니다."
              },
              {
                name: "activation",
                explanation:
                  "찾아낸 특징을 어떻게 처리할지 정하는 규칙입니다. 'relu'는 가장 널리 쓰이는 기본 규칙입니다."
              }
            ]
          }
        },
        {
          type: "Max_pooling_2d",
          title: "Max_pooling_2d",
          desc: "영역별 최댓값 추출",
          category: "layer",
          apiDataTemplate: {
            type: "max_pooling_2d",
            options: [{ key: "pool_size", label: "Pool Size", value: "2, 2", type: "text" }]
          },
          details: {
            description: "이미지의 중요한 특징만 남기고 크기를 줄여주는 '핵심 요약' 도구입니다.",
            usage:
              "Conv_2d 블록 다음에 사용하여, 모델이 너무 세부적인 정보에 집착하지 않고 전체적인 특징을 보도록 도와줍니다. 계산 속도도 빨라집니다.",
            parameters: [
              {
                name: "pool_size",
                explanation:
                  "얼마나 큰 영역에서 요약할지 정하는 크기입니다. [2, 2]는 2x2 픽셀 영역에서 가장 중요한 값 하나만 남긴다는 의미입니다."
              }
            ]
          }
        },
        {
          type: "Flatten",
          title: "Flatten",
          desc: "1차원 데이터로 변경",
          category: "layer",
          apiDataTemplate: { type: "flatten", options: [] },
          details: {
            description:
              "2차원, 3차원 등 입체적인 데이터를 1줄로 길게 펴주는 '다리미' 역할을 합니다.",
            usage:
              "이미지 특징 추출(Conv_2d)이 끝난 후, 최종 결정을 내리는 Dense 블록에 데이터를 전달하기 전에 반드시 사용됩니다.",
            parameters: []
          }
        },
        {
          type: "Dense",
          title: "Dense",
          desc: "신경망 계층",
          category: "layer",
          apiDataTemplate: {
            type: "dense",
            options: [
              { key: "units", label: "Units", value: 10, type: "number" },
              {
                key: "activation",
                label: "Activation",
                value: "softmax",
                type: "select",
                choices: ["softmax", "relu", "sigmoid"]
              }
            ]
          },
          details: {
            description:
              "가장 기본적인 인공신경망 층입니다. 모든 입력과 출력을 촘촘하게(dense) 연결하여 패턴을 학습하고 결정을 내립니다.",
            usage:
              "이미지에서 특징 추출이 끝난 후, 최종적으로 분류나 예측을 할 때 주로 사용됩니다. 예를 들어, 10개의 숫자 중 하나를 맞추는 문제의 마지막에 사용됩니다.",
            parameters: [
              {
                name: "units",
                explanation:
                  "이 계층이 내릴 수 있는 결정의 종류(개수) 또는 출력의 차원입니다. 10개 숫자를 분류한다면 10이 됩니다."
              },
              {
                name: "activation",
                explanation:
                  "최종 결정 방식을 정합니다. 'softmax'는 여러 개 중 하나를 고르는 '확률 게임'에 특화된 규칙입니다."
              }
            ]
          }
        }
      ]
    }
  };

  function handleDragStart(e, blockInfo) {
    e.dataTransfer.setData("application/json", JSON.stringify(blockInfo));
  }

  function showDetails(block) {
    detailedBlockInfo = block;
    showDetailModal = true;
  }
</script>

{#if showDetailModal}
  <BlockDetailModal blockInfo={detailedBlockInfo} on:close={() => (showDetailModal = false)} />
{/if}

<aside>
  <h3 class="sidebar-title">Model Blocks</h3>
  <div class="category-buttons">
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
  <div class="block-list-container">
    {#if activeCategoryKey && sidebarCategories[activeCategoryKey]}
      {#each sidebarCategories[activeCategoryKey].blocks as b (b.title)}
        <div
          role="presentation"
          class="block-template"
          draggable="true"
          on:dragstart={(e) => handleDragStart(e, b)}
        >
          <div class="block-template-title">{b.title}</div>
          <div class="block-template-desc">{b.desc}</div>
          <button
            class="detail-button"
            title="{b.title} 상세 정보 보기"
            on:click|stopPropagation={() => showDetails(b)}>?</button
          >
        </div>
      {/each}
    {/if}
  </div>
</aside>

<style>
  aside {
    width: 220px;
    background: #f5f6fa;
    border-right: 1px solid #e1e1e1;
    padding: 16px;
    display: flex;
    flex-direction: column;
  }
  .sidebar-title {
    margin-top: 0;
    margin-bottom: 20px;
    font-size: 1.2em;
    font-weight: 600;
    color: #2c3e50;
    text-align: center;
  }
  .category-buttons {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-bottom: 20px;
  }
  .category-button {
    padding: 12px 15px;
    border: 1px solid #d1d8e0;
    border-radius: 8px;
    background: white;
    cursor: pointer;
    font-size: 1em;
    font-weight: 600;
    color: #495057;
    transition: all 0.2s ease;
    text-align: left;
  }
  .category-button.active {
    background: #3498db;
    color: white;
    border-color: #3498db;
  }
  .category-button:hover:not(.active) {
    border-color: #a5b1c2;
    background: #fdfdfd;
  }
  .block-list-container {
    flex-grow: 1;
    overflow-y: auto;
  }
  .block-template {
    position: relative;
    background: #fff;
    border: 1px solid #d1d8e0;
    border-radius: 8px;
    padding: 12px;
    margin-bottom: 12px;
    cursor: grab;
    transition:
      box-shadow 0.2s,
      transform 0.2s;
  }
  .block-template:hover {
    box-shadow: 0 4px 12px rgba(44, 62, 80, 0.1);
    transform: translateY(-2px);
  }
  .block-template-title {
    font-weight: 600;
    color: #2c3e50;
    margin-bottom: 4px;
  }
  .block-template-desc {
    font-size: 0.85em;
    color: #7f8c8d;
  }
  .detail-button {
    position: absolute;
    top: 8px;
    right: 8px;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    border: 1px solid #d1d8e0;
    background-color: white;
    color: #7f8c8d;
    font-weight: bold;
    font-size: 14px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s;
  }
  .detail-button:hover {
    background-color: #3498db;
    color: white;
    border-color: #3498db;
    transform: scale(1.1);
  }
</style>
