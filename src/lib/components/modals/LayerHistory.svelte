<script>
  // @ts-nocheck
  import { createEventDispatcher } from "svelte";
  import { X, Layers, ArrowRight, Database, Cpu, Network, Shuffle } from "@lucide/svelte";

  export let open = false;
  export let layerData = null;

  const dispatch = createEventDispatcher();

  // 디버깅을 위한 reactive statement
  $: if (open) {
    console.log("LayerHistory 모달 열림:", { open, layerData });
  }

  // 레이어 타입별 아이콘 매핑
  const layerIcons = {
    input: Database,
    conv2d: Cpu,
    conv_2d: Cpu,
    maxpooling2d: Network,
    max_pooling_2d: Network,
    dense: Network,
    dropout: Shuffle,
    flatten: Shuffle,
    batch_normalization: Network,
    activation: Shuffle,
    dataset: Database
  };

  // 레이어 타입별 색상 (실제 블록 색상과 일치)
  const layerColors = {
    dataset: "#2c3e50", // dataset, custom_dataset
    dense: "#16a085", // dense, einsum_dense, activation, embedding, masking, identity
    conv_2d: "#2980b9", // conv_1d, conv_2d, conv_3d, separable_conv_1d, separable_conv_2d, depthwise_conv_1d, depthwise_conv_2d, conv_1d_transpose, conv_2d_transpose, conv_3d_transpose
    max_pooling_2d: "#8e44ad", // max_pooling_1d, max_pooling_2d, max_pooling_3d, average_pooling_1d, average_pooling_2d, average_pooling_3d, global_max_pooling_1d, global_max_pooling_2d, global_max_pooling_3d, global_average_pooling_1d, global_average_pooling_2d, global_average_pooling_3d
    dropout: "#e74c3c", // dropout
    flatten: "#f39c12", // reshape, flatten, permute, repeat_vector, cropping_1d, cropping_2d, cropping_3d, up_sampling_1d, up_sampling_2d, up_sampling_3d, zero_padding_1d, zero_padding_2d, zero_padding_3d
    input: "#2c3e50", // dataset과 동일
    conv2d: "#2980b9", // conv_2d와 동일
    maxpooling2d: "#8e44ad", // max_pooling_2d와 동일
    batch_normalization: "#16a085", // dense와 동일
    activation: "#16a085" // dense와 동일
  };

  function handleClose() {
    dispatch("close");
  }

  function getLayerIcon(type) {
    return layerIcons[type] || Layers;
  }

  function getLayerColor(type) {
    return layerColors[type] || "#6B7280";
  }

  function formatLayerName(layer) {
    // 블록 기반 레이어 정보 처리
    if (layer.name && layer.name !== layer.type) {
      return layer.name;
    }

    if (layer.type === "input") {
      return `입력 (${layer.config?.batch_input_shape?.[1] || "?"}x${layer.config?.batch_input_shape?.[2] || "?"}x${layer.config?.batch_input_shape?.[3] || "?"})`;
    }

    if (layer.type === "conv2d" || layer.type === "conv_2d") {
      const filters = layer.config?.filters || "?";
      const kernelSize = layer.config?.kernel_size || "?";
      return `Conv2D (${filters} filters, ${kernelSize}x${kernelSize})`;
    }

    if (layer.type === "maxpooling2d" || layer.type === "max_pooling_2d") {
      const poolSize = layer.config?.pool_size || "?";
      return `MaxPooling2D (${poolSize}x${poolSize})`;
    }

    if (layer.type === "dense") {
      const units = layer.config?.units || "?";
      return `Dense (${units} units)`;
    }

    if (layer.type === "dropout") {
      const rate = layer.config?.rate || "?";
      return `Dropout (${rate})`;
    }

    if (layer.type === "flatten") {
      return "Flatten";
    }

    if (layer.type === "batch_normalization") {
      return "BatchNormalization";
    }

    if (layer.type === "activation") {
      const activation = layer.config?.activation || "?";
      return `Activation (${activation})`;
    }

    // 블록 타입 기반 이름 생성
    const blockTypeNames = {
      dataset: "데이터셋",
      conv2d: "합성곱 레이어",
      conv_2d: "합성곱 레이어",
      maxpooling2d: "풀링 레이어",
      max_pooling_2d: "풀링 레이어",
      dense: "완전연결 레이어",
      dropout: "드롭아웃",
      flatten: "평탄화",
      batch_normalization: "배치 정규화",
      activation: "활성화 함수"
    };

    return blockTypeNames[layer.type] || layer.type;
  }

  function getLayerDescription(layer) {
    const descriptions = {
      input: "데이터 입력 레이어",
      conv2d: "2D 합성곱 레이어 - 이미지 특징 추출",
      conv_2d: "2D 합성곱 레이어 - 이미지 특징 추출",
      maxpooling2d: "2D 최대 풀링 레이어 - 차원 축소",
      max_pooling_2d: "2D 최대 풀링 레이어 - 차원 축소",
      dense: "완전 연결 레이어 - 분류 수행",
      dropout: "드롭아웃 레이어 - 과적합 방지",
      flatten: "평탄화 레이어 - 1D로 변환",
      batch_normalization: "배치 정규화 레이어 - 학습 안정화",
      activation: "활성화 함수 레이어",
      dataset: "데이터셋 - 학습 데이터"
    };

    return descriptions[layer.type] || "레이어";
  }
</script>

{#if open}
  <div class="modal-backdrop">
    <div class="modal-content bg-background border-border border" role="dialog" aria-modal="true">
      <div class="modal-header">
        <div class="header-left">
          <Layers size={24} class="text-primary" />
          <h2>레이어 구성 히스토리</h2>
        </div>
        <button class="close-button" on:click={handleClose} title="닫기">
          <X size={20} />
        </button>
      </div>

      <div class="modal-body">
        {#if !layerData || !layerData.layers || layerData.layers.length === 0}
          <div class="empty-state">
            <Layers size={48} class="text-muted-foreground" />
            <h3>레이어 정보가 없습니다</h3>
            <p>이 학습에서는 레이어 구성 정보가 저장되지 않았습니다.</p>
          </div>
        {:else}
          <div class="layer-container">
            <div class="layer-info">
              <h3>총 {layerData.layers.length}개 레이어</h3>
              {#if layerData.total_params}
                <p class="param-count">총 파라미터: {layerData.total_params.toLocaleString()}개</p>
              {/if}
            </div>

            <div class="layer-flow">
              {#each layerData.layers as layer, index (`layer-${index}-${layer.type}-${layer.name || "unnamed"}`)}
                <div class="layer-item">
                  <div class="layer-icon" style="background-color: {getLayerColor(layer.type)}">
                    <svelte:component this={getLayerIcon(layer.type)} size={20} color="white" />
                  </div>

                  <div class="layer-content">
                    <h4 class="layer-name">{formatLayerName(layer)}</h4>
                    <p class="layer-description">{getLayerDescription(layer)}</p>

                    {#if layer.config}
                      <div class="layer-config">
                        {#if layer.config.activation && layer.type !== "activation"}
                          <span class="config-tag">활성화: {layer.config.activation}</span>
                        {/if}
                        {#if layer.config.padding}
                          <span class="config-tag">패딩: {layer.config.padding}</span>
                        {/if}
                        {#if layer.config.strides}
                          <span class="config-tag">스트라이드: {layer.config.strides}</span>
                        {/if}
                      </div>
                    {/if}
                  </div>

                  {#if index < layerData.layers.length - 1}
                    <div class="layer-arrow">
                      <ArrowRight size={16} />
                    </div>
                  {/if}
                </div>
              {/each}
            </div>
          </div>
        {/if}
      </div>
    </div>
  </div>
{/if}

<style>
  .modal-backdrop {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    background-color: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 9999;
    backdrop-filter: blur(4px);
  }

  .modal-content {
    width: 90vw;
    max-width: 800px;
    max-height: 80vh;
    border-radius: 12px;
    box-shadow: 0 20px 40px rgba(0, 0, 0, 0.15);
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .modal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 20px 24px;
    border-bottom: 1px solid var(--border);
    background-color: var(--background);
  }

  .header-left {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .header-left h2 {
    margin: 0;
    font-size: 1.25rem;
    font-weight: 600;
    color: var(--foreground);
  }

  .close-button {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border: none;
    border-radius: 6px;
    background: transparent;
    color: var(--muted-foreground);
    cursor: pointer;
    transition: all 0.2s;
  }

  .close-button:hover {
    background-color: var(--muted);
    color: var(--foreground);
  }

  .modal-body {
    flex: 1;
    overflow-y: auto;
    padding: 0;
  }

  .empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 60px 20px;
    text-align: center;
    color: var(--muted-foreground);
  }

  .empty-state h3 {
    margin: 16px 0 8px 0;
    font-size: 1.125rem;
    font-weight: 600;
  }

  .empty-state p {
    margin: 0;
    font-size: 0.875rem;
  }

  .layer-container {
    padding: 20px;
  }

  .layer-info {
    margin-bottom: 20px;
    padding-bottom: 16px;
    border-bottom: 1px solid var(--border);
  }

  .layer-info h3 {
    margin: 0 0 8px 0;
    font-size: 1.125rem;
    font-weight: 600;
    color: var(--foreground);
  }

  .param-count {
    margin: 0;
    font-size: 0.875rem;
    color: var(--muted-foreground);
  }

  .layer-flow {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .layer-item {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 16px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background-color: var(--background);
    transition: all 0.2s;
  }

  .layer-item:hover {
    background-color: var(--muted);
    border-color: var(--primary);
  }

  .layer-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 48px;
    height: 48px;
    border-radius: 8px;
    flex-shrink: 0;
  }

  .layer-content {
    flex: 1;
    min-width: 0;
  }

  .layer-name {
    margin: 0 0 4px 0;
    font-size: 1rem;
    font-weight: 600;
    color: var(--foreground);
  }

  .layer-description {
    margin: 0 0 8px 0;
    font-size: 0.875rem;
    color: var(--muted-foreground);
  }

  .layer-config {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .config-tag {
    padding: 2px 8px;
    background-color: var(--muted);
    border-radius: 12px;
    font-size: 0.75rem;
    color: var(--foreground);
  }

  .layer-arrow {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    color: var(--muted-foreground);
    flex-shrink: 0;
  }

  .bg-background {
    background-color: var(--background);
  }

  .border-border {
    border-color: var(--border);
  }
</style>
