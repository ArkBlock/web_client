// 서버에 저장할 JSON 포맷으로 변환하는 함수
/* eslint-disable */
//@ts-nocheck
import { availableBlocks } from "$lib/constants/blocks.js";

export function convertToServerFormat(
  blocks,
  connections,
  canvas,
  name,
  description,
  compile = undefined,
  fit = undefined,
  optimizedBlocks = []
) {
  // 1. 블록 연결 정보를 위한 nextIdMap 생성
  const nextIdMap = {};
  connections.forEach((conn) => {
    if (!nextIdMap[conn.from]) nextIdMap[conn.from] = [];
    nextIdMap[conn.from].push(conn.to);
  });

  // 2. 모든 블록을 서버 명세에 맞게 inputs/layers로 분리
  const inputs = blocks
    .filter((b) => b.apiData?.type === "dataset" || b.apiData?.type === "custom_dataset")
    .map((b) => {
      let inputType;
      if (b.apiData.type === "custom_dataset") {
        inputType = "custom";
      } else {
        // 서버 enum 매핑 (최소한의 변환)
        const key = (b.title || "").toLowerCase().replace(/_/g, " ").trim();
        const DATASET_TYPE_MAP = {
          mnist: "mnist",
          cifar10: "cifar10",
          cifar100: "cifar100",
          fashion_mnist: "fashion_mnist"
        };
        inputType = DATASET_TYPE_MAP[key] || key.replace(/ /g, "_");
      }
      let options = {};
      if (b.apiData.type === "custom_dataset" && b.apiData.options) {
        const customIdOpt = b.apiData.options.find((opt) => opt.key === "custom_id");
        if (customIdOpt) options.custom_id = customIdOpt.value;

        // ??
        if (b.apiData.custom_id) {
          options.custom_id = b.apiData.custom_id;
        }
      }
      // 최적화 상태를 옵션에 포함 (임시로 주석 처리)
      // if (b.apiData?.isOptimized) {
      //   options.isOptimized = true;
      // }

      return {
        id: b.id,
        type: inputType,
        options,
        next_ids: nextIdMap[b.id] || [],
        image_size: b.apiData?.image_size
      };
    });

  const layers = blocks
    .filter((b) => b.apiData?.type !== "dataset" && b.apiData?.type !== "custom_dataset")
    .map((b) => {
      let options = {};
      if (b.apiData && Array.isArray(b.apiData.options)) {
        b.apiData.options.forEach((opt) => {
          if (opt.key === "fileInfo") return;
          let value = opt.value;
          if (
            [
              "kernel_size",
              "strides",
              "pool_size",
              "cropping",
              "padding",
              "dims",
              "target_shape",
              "units"
            ].includes(opt.key)
          ) {
            let parsedValue = [];
            if (typeof value === "number") parsedValue = [value];
            else if (typeof value === "string") {
              parsedValue = value
                .split(",")
                .map((s) => parseInt(s.trim(), 10))
                .filter((n) => !isNaN(n));
            }
            if (parsedValue.length > 0) {
              const finalValue = parsedValue.length === 1 ? parsedValue[0] : parsedValue;
              options[opt.key] = finalValue;
            } else {
              options[opt.key] = value;
            }
          } else {
            options[opt.key] = value;
          }
        });
      }
      // 최적화 상태를 옵션에 포함 (임시로 주석 처리)
      // if (b.apiData?.isOptimized) {
      //   options.isOptimized = true;
      // }

      return {
        id: b.id,
        type: b.apiData?.type || b.type,
        options,
        next_ids: nextIdMap[b.id] || []
      };
    });

  // 3. metadata용 블록 위치 정보
  const block_pos = blocks.map((b) => ({
    id: b.id,
    pos: [b.x, b.y]
  }));

  // 4. 이름, 설명, 카메라 위치 등 메타데이터 조립
  const metadata = {
    name: name,
    description: description,
    camera: {
      pos: [canvas?.x ?? 0, canvas?.y ?? 0],
      zoom: canvas?.zoom ?? 1
    },
    block_pos
  };

  // 최적화된 블록이 있을 때 metadata에 추가
  if (optimizedBlocks && optimizedBlocks.length > 0) {
    metadata.optimized_blocks = optimizedBlocks;
  }

  // 5. compile/fit 정보
  const compileObj = compile || {
    optimizer: {
      type: "adam",
      learning_rate: 0.001
    },
    loss: "sparse_categorical_crossentropy",
    metrics: ["accuracy"]
  };
  const fitObj = fit || { epochs: 10, batch_size: 128 };

  // 6. 최종 JSON 객체 조립 (서버 명세)
  const result = {
    version: 1,
    inputs,
    layers,
    compile: compileObj,
    fit: fitObj,
    metadata
  };

  return result;
}

// 블록 id를 생성하는 유틸리티 함수 (항상 int 반환)
let nextBlockId = 1;
export function getNextBlockId(existingBlocks = []) {
  // 기존 블록들 중 최대 ID를 찾아서 nextBlockId를 업데이트
  if (existingBlocks.length > 0) {
    const maxExistingId = Math.max(
      ...existingBlocks.map((b) => {
        const id = typeof b.id === "number" ? b.id : parseInt(b.id, 10) || 0;
        return id;
      })
    );
    // nextBlockId가 maxExistingId보다 작거나 같으면 업데이트
    if (nextBlockId <= maxExistingId) {
      nextBlockId = maxExistingId + 1;
    }
  }

  // 현재 nextBlockId를 반환하고 1 증가
  const currentId = nextBlockId;
  nextBlockId++;
  return currentId;
}

// 블록 타입을 올바른 제목으로 변환하는 함수(대문자로 안나와서 ㅠㅠ)
function getBlockTitleFromType(type) {
  const titleMap = {
    // 데이터셋
    mnist: "MNIST",
    cifar10: "CIFAR10",
    cifar100: "CIFAR100",
    fashion_mnist: "Fashion MNIST",

    // 회귀
    dense: "Dense",
    activation: "Activation",
    einsum_dense: "EinsumDense",
    embedding: "Embedding",
    masking: "Masking",

    // 합성곱
    conv_1d: "Conv1D",
    conv_2d: "Conv2D",
    conv_3d: "Conv3D",
    separable_conv_1d: "SeparableConv1D",
    separable_conv_2d: "SeparableConv2D",
    depthwise_conv_1d: "DepthwiseConv1D",
    depthwise_conv_2d: "DepthwiseConv2D",
    conv_1d_transpose: "Conv1DTranspose",
    conv_2d_transpose: "Conv2DTranspose",
    conv_3d_transpose: "Conv3DTranspose",

    // 풀링
    max_pooling_1d: "MaxPooling1D",
    max_pooling_2d: "MaxPooling2D",
    max_pooling_3d: "MaxPooling3D",
    average_pooling_1d: "AveragePooling1D",
    average_pooling_2d: "AveragePooling2D",
    average_pooling_3d: "AveragePooling3D",
    global_max_pooling_1d: "GlobalMaxPooling1D",
    global_max_pooling_2d: "GlobalMaxPooling2D",
    global_max_pooling_3d: "GlobalMaxPooling3D",
    global_average_pooling_1d: "GlobalAveragePooling1D",
    global_average_pooling_2d: "GlobalAveragePooling2D",
    global_average_pooling_3d: "GlobalAveragePooling3D",

    // 정규화
    dropout: "Dropout",
    batch_normalization: "BatchNormalization",

    // 변환
    flatten: "Flatten",
    reshape: "Reshape",
    repeat_vector: "RepeatVector",
    permute: "Permute",
    cropping_1d: "Cropping1D",
    cropping_2d: "Cropping2D",
    cropping_3d: "Cropping3D",
    up_sampling_1d: "UpSampling1D",
    up_sampling_2d: "UpSampling2D",
    up_sampling_3d: "UpSampling3D",
    zero_padding_1d: "ZeroPadding1D",
    zero_padding_2d: "ZeroPadding2D",
    zero_padding_3d: "ZeroPadding3D",

    //순환
    lstm: "LSTM",
    simple_rnn: "SimpleRNN"
  };

  return titleMap[type] || type.replace(/_/g, " ");
}

// blocks 복원: inputs+layers를 모두 합쳐서 blocks로 변환
export function restoreBlocksFromServer(data) {
  const blocks = [];
  // 최적화된 블록 ID 목록 가져오기 (metadata에서 optimized_blocks 필드 사용)
  const optimizedBlockIds = data.metadata?.optimized_blocks || [];

  // 블록 타입별 옵션 템플릿 맵 생성
  const blockOptionTemplateMap = {};
  for (const block of availableBlocks) {
    blockOptionTemplateMap[block.type] = block.apiDataTemplate.options;
  }
  if (data.inputs && Array.isArray(data.inputs)) {
    data.inputs.forEach((b) => {
      const xRaw = data.metadata?.block_pos?.find(
        (p) =>
          (typeof p.id === "number" ? p.id : parseInt(p.id, 10)) ===
          (typeof b.id === "number" ? b.id : parseInt(b.id, 10))
      )?.pos?.[0];
      const yRaw = data.metadata?.block_pos?.find(
        (p) =>
          (typeof p.id === "number" ? p.id : parseInt(p.id, 10)) ===
          (typeof b.id === "number" ? b.id : parseInt(b.id, 10))
      )?.pos?.[1];
      const x = isNaN(Number(xRaw)) ? 0 : Number(xRaw);
      const y = isNaN(Number(yRaw)) ? 0 : Number(yRaw);
      let blockType, title, color;
      if (b.type === "custom") {
        blockType = "custom_dataset";
        title = "Custom";
        color = "#848284";
      } else {
        blockType = "dataset";
        title = getBlockTitleFromType(b.type || "unknown");
        color = "#848284";
      }
      // 옵션 병합
      let templateOptions = blockOptionTemplateMap[blockType] || [];
      let serverOptions = b.options || {};
      let mergedOptions = templateOptions.map((opt) => {
        return {
          ...opt,
          value: serverOptions[opt.key] !== undefined ? serverOptions[opt.key] : opt.value
        };
      });

      const blockId = typeof b.id === "number" ? b.id : parseInt(b.id, 10);
      const isOptimized = optimizedBlockIds.includes(blockId);
      blocks.push({
        id: blockId,
        type: blockType,
        // title: title.replace(/_/g, " "),
        title: title,
        x,
        y,
        category: "input",
        apiData: {
          type: blockType,
          options: mergedOptions,
          custom_id: serverOptions.custom_id,
          image_size: b.type === "custom" ? b.image_size : null
          // isOptimized: optimizedBlockIds.includes(blockId) || serverOptions.isOptimized === true
        },
        parameterChild: null,
        isSelected: false,
        isDragging: false,
        color: color,
        isSettingsOpen: false,
        isRunning: false,
        hotkey: null,
        isOptimized: optimizedBlockIds.includes(blockId)
      });
    });
  }
  if (data.layers && Array.isArray(data.layers)) {
    data.layers.forEach((b) => {
      const xRaw = data.metadata?.block_pos?.find(
        (p) =>
          (typeof p.id === "number" ? p.id : parseInt(p.id, 10)) ===
          (typeof b.id === "number" ? b.id : parseInt(b.id, 10))
      )?.pos?.[0];
      const yRaw = data.metadata?.block_pos?.find(
        (p) =>
          (typeof p.id === "number" ? p.id : parseInt(p.id, 10)) ===
          (typeof b.id === "number" ? b.id : parseInt(b.id, 10))
      )?.pos?.[1];
      const x = isNaN(Number(xRaw)) ? 0 : Number(xRaw);
      const y = isNaN(Number(yRaw)) ? 0 : Number(yRaw);
      let title = getBlockTitleFromType(b.type || "unknown");
      // 옵션 병합
      let templateOptions = blockOptionTemplateMap[b.type] || [];
      let serverOptions = b.options || {};
      let mergedOptions = templateOptions.map((opt) => {
        return {
          ...opt,
          value: serverOptions[opt.key] !== undefined ? serverOptions[opt.key] : opt.value
        };
      });
      const blockId = typeof b.id === "number" ? b.id : parseInt(b.id, 10);
      const isOptimized = optimizedBlockIds.includes(blockId);
      blocks.push({
        id: blockId,
        type: b.type ?? "unknown",
        title: title,
        x,
        y,
        category: "layer",
        apiData: {
          type: b.type ?? "unknown",
          options: mergedOptions
          // isOptimized: optimizedBlockIds.includes(blockId) || serverOptions.isOptimized === true
        },
        parameterChild: null,
        isSelected: false,
        isDragging: false,
        color: "#f3f6fa",
        isSettingsOpen: false,
        isRunning: false,
        hotkey: null,
        isOptimized: optimizedBlockIds.includes(blockId)
      });
    });
  }
  return blocks;
}

// 서버에서 받은 데이터를 Svelte store용 connections 배열로 복원하는 함수
export function restoreConnectionsFromServer(data) {
  const cons = [];

  // blocks 배열이 있으면(새 포맷) blocks 기준으로 연결 복원
  if (data.blocks && Array.isArray(data.blocks)) {
    data.blocks.forEach((b) => {
      (b.next_ids || []).forEach((to) => {
        cons.push({
          id: `conn-${Number(b.id)}-${Number(to)}`,
          from: Number(b.id),
          to: Number(to)
        });
      });
    });
    return cons;
  }

  // 구버전 포맷 지원 (inputs/layers 분리) - 하위 호환성
  // inputs의 next_ids 기반 연결 복원
  (data.inputs || []).forEach((b) => {
    (b.next_ids || []).forEach((to) => {
      cons.push({ id: `conn-${Number(b.id)}-${Number(to)}`, from: Number(b.id), to: Number(to) });
    });
  });

  // layers의 next_ids 기반 연결 복원
  (data.layers || []).forEach((b) => {
    (b.next_ids || []).forEach((to) => {
      cons.push({ id: `conn-${Number(b.id)}-${Number(to)}`, from: Number(b.id), to: Number(to) });
    });
  });

  return cons;
}
