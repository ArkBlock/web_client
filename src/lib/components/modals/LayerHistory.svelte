<script>
  // @ts-nocheck
  import { createEventDispatcher } from "svelte";
  import {
    X,
    Layers,
    ArrowRight,
    Database,
    Cpu,
    Network,
    Shuffle,
    Repeat,
    Box
  } from "@lucide/svelte";

  export let open = false;
  export let layerData = null;

  const dispatch = createEventDispatcher();

  // 디버깅을 위한 reactive statement
  $: if (open) {
    console.log("LayerHistory 모달 열림:", { open, layerData });
  }

  // 카테고리별 아이콘 매핑
  const categoryIcons = {
    데이터셋: Database,
    기반: Box,
    합성곱: Cpu,
    풀링: Network,
    정규화: Shuffle,
    변환: Shuffle,
    순환: Repeat
  };

  // 카테고리별 색상 매핑 (실제 블록 색상과 일치)
  const categoryColors = {
    데이터셋: "#2c3e50",
    기반: "#16a085",
    합성곱: "#2980b9",
    풀링: "#8e44ad",
    정규화: "#e74c3c",
    변환: "#f39c12",
    순환: "#e67e22"
  };

  // 카테고리별 이름 매핑
  const categoryNames = {
    데이터셋: "데이터셋",
    기반: "완전연결 레이어",
    합성곱: "합성곱 레이어",
    풀링: "풀링 레이어",
    정규화: "정규화 레이어",
    변환: "변환 레이어",
    순환: "순환 레이어"
  };

  // 카테고리별 설명 매핑
  const categoryDescriptions = {
    데이터셋: "데이터 입력 레이어",
    기반: "완전 연결 레이어 - 분류 수행",
    합성곱: "합성곱 레이어 - 이미지 특징 추출",
    풀링: "풀링 레이어 - 차원 축소",
    정규화: "정규화 레이어 - 학습 안정화",
    변환: "변환 레이어 - 데이터 형태 변경",
    순환: "순환 레이어 - 시퀀스 데이터 처리"
  };

  // 레이어 타입을 카테고리로 매핑하는 함수
  function getLayerCategory(layerType) {
    const categoryMap = {
      // 데이터셋
      mnist: "데이터셋",
      cifar10: "데이터셋",
      cifar100: "데이터셋",
      fashion_mnist: "데이터셋",
      custom_dataset: "데이터셋",

      // 기반
      dense: "기반",
      activation: "기반",
      einsum_dense: "기반",
      embedding: "기반",
      masking: "기반",

      // 합성곱
      conv_1d: "합성곱",
      conv_2d: "합성곱",
      conv_3d: "합성곱",
      separable_conv_1d: "합성곱",
      separable_conv_2d: "합성곱",
      depthwise_conv_1d: "합성곱",
      depthwise_conv_2d: "합성곱",
      conv_1d_transpose: "합성곱",
      conv_2d_transpose: "합성곱",
      conv_3d_transpose: "합성곱",
      conv2d: "합성곱", // 하위 호환성
      conv1d: "합성곱", // 하위 호환성

      // 풀링
      max_pooling_1d: "풀링",
      max_pooling_2d: "풀링",
      max_pooling_3d: "풀링",
      average_pooling_1d: "풀링",
      average_pooling_2d: "풀링",
      average_pooling_3d: "풀링",
      global_max_pooling_1d: "풀링",
      global_max_pooling_2d: "풀링",
      global_max_pooling_3d: "풀링",
      global_average_pooling_1d: "풀링",
      global_average_pooling_2d: "풀링",
      global_average_pooling_3d: "풀링",
      maxpooling2d: "풀링", // 하위 호환성
      maxpooling1d: "풀링", // 하위 호환성

      // 정규화
      dropout: "정규화",
      batch_normalization: "정규화",

      // 변환
      reshape: "변환",
      flatten: "변환",
      repeat_vector: "변환",
      permute: "변환",
      cropping_1d: "변환",
      cropping_2d: "변환",
      cropping_3d: "변환",
      up_sampling_1d: "변환",
      up_sampling_2d: "변환",
      up_sampling_3d: "변환",
      zero_padding_1d: "변환",
      zero_padding_2d: "변환",
      zero_padding_3d: "변환",

      // 순환
      simple_rnn: "순환",
      lstm: "순환"
    };

    return categoryMap[layerType] || "기반";
  }

  // 카테고리별 파라미터 포맷팅 함수
  function formatLayerParameters(layer) {
    const category = getLayerCategory(layer.type);

    switch (category) {
      case "데이터셋": {
        if (layer.config?.batch_input_shape) {
          const shape = layer.config.batch_input_shape;
          return `(${shape[1] || "?"}x${shape[2] || "?"}x${shape[3] || "?"})`;
        }
        return "";
      }

      case "합성곱": {
        const filters = layer.config?.filters || "?";
        const kernelSize = layer.config?.kernel_size || "?";
        return `(${filters} filters, ${kernelSize}x${kernelSize})`;
      }

      case "풀링": {
        const poolSize = layer.config?.pool_size || "?";
        return `(${poolSize}x${poolSize})`;
      }

      case "기반": {
        if (layer.type === "dense") {
          const units = layer.config?.units || "?";
          return `(${units} units)`;
        }
        return "";
      }

      case "정규화": {
        if (layer.type === "dropout") {
          const rate = layer.config?.rate || "?";
          return `(${rate})`;
        }
        return "";
      }

      case "변환": {
        if (layer.type === "flatten") {
          return "";
        }
        return "";
      }

      case "순환": {
        if (layer.type === "lstm") {
          const units = layer.config?.units || "?";
          return `(${units} units)`;
        }
        if (layer.type === "simple_rnn") {
          const units = layer.config?.units || "?";
          return `(${units} units)`;
        }
        return "";
      }

      default:
        return "";
    }
  }

  function handleClose() {
    dispatch("close");
  }

  function getLayerIcon(layer) {
    const category = getLayerCategory(layer.type);
    return categoryIcons[category] || Layers;
  }

  function getLayerColor(layer) {
    const category = getLayerCategory(layer.type);
    return categoryColors[category] || "#6B7280";
  }

  function formatLayerName(layer) {
    // 블록 기반 레이어 정보 처리
    if (layer.name && layer.name !== layer.type) {
      return layer.name;
    }

    const category = getLayerCategory(layer.type);
    const categoryName = categoryNames[category] || layer.type;
    const parameters = formatLayerParameters(layer);

    // 특별한 케이스들
    if (layer.type === "input") {
      return `입력 ${parameters}`;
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

    // 카테고리 기반 이름 생성
    return `${categoryName} ${parameters}`.trim();
  }

  function getLayerDescription(layer) {
    const category = getLayerCategory(layer.type);
    return categoryDescriptions[category] || "레이어";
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
                  <div class="layer-icon" style="background-color: {getLayerColor(layer)}">
                    <svelte:component this={getLayerIcon(layer)} size={20} color="white" />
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
