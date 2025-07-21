// 서버에 저장할 JSON 포맷으로 변환하는 함수
/* eslint-disable */
//@ts-nocheck

export function convertToServerFormat(
  blocks,
  connections,
  canvas,
  name,
  description,
  compile = undefined,
  fit = undefined
) {
  // 1. 블록 연결 정보를 위한 nextIdMap 생성
  const nextIdMap = {};
  connections.forEach((conn) => {
    if (!nextIdMap[conn.from]) nextIdMap[conn.from] = [];
    nextIdMap[conn.from].push(conn.to);
  });

  // 2. 블록 순서를 위한 위상 정렬(간단 버전, 실제 서비스에서는 더 견고한 정렬 필요)
  // 현재는 blocks 배열 순서를 그대로 사용 (첫 번째가 입력, 나머지는 레이어)
  // 실제 서비스에서는 Canvas.svelte의 generateTrainingJSON과 유사한 로직 필요
  // 입력 블록(데이터셋/커스텀 데이터셋) 찾기
  const inputBlocks = blocks.filter(
    (b) => b.apiData?.type === "dataset" || b.apiData?.type === "custom_dataset"
  );
  const layersBlocks = blocks.filter(
    (b) => b.apiData?.type !== "dataset" && b.apiData?.type !== "custom_dataset"
  );

  // 입력 블록은 반드시 1개만 허용
  let inputs = [];
  if (inputBlocks.length > 0) {
    const b = inputBlocks[0];
    let inputType = b.apiData.type === "custom_dataset" ? "custom" : (b.title || "").toLowerCase();
    let options = {};
    if (b.apiData.type === "custom_dataset" && b.apiData.options) {
      // 커스텀 데이터셋의 경우 custom_id 옵션 추출
      const customIdOpt = b.apiData.options.find((opt) => opt.key === "custom_id");
      if (customIdOpt) options.custom_id = customIdOpt.value;
    }
    inputs.push({
      id: b.id,
      type: inputType,
      options,
      next_ids: nextIdMap[b.id] || []
    });
  }

  // 3. 레이어 블록 정보 생성
  const layers = layersBlocks.map((b) => {
    // apiData.options에서 옵션 객체 생성
    let options = {};
    if (b.apiData && Array.isArray(b.apiData.options)) {
      b.apiData.options.forEach((opt) => {
        if (opt.key === "fileInfo") return;
        let value = opt.value;
        // 커널, 스트라이드 등은 배열로 변환
        if (
          [
            "kernel_size",
            "strides",
            "pool_size",
            "cropping",
            //"padding",
            "dims",
            "target_shape"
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
          if (parsedValue.length > 0)
            options[opt.key] = parsedValue.length === 1 ? parsedValue[0] : parsedValue;
        } else {
          options[opt.key] = value;
        }
      });
    }
    return {
      id: b.id,
      type: b.apiData?.type || b.type,
      options,
      next_ids: nextIdMap[b.id] || []
    };
  });

  // 4. 블록 위치 정보(metadata용) 생성
  const block_pos = blocks.map((b) => ({
    id: b.id,
    pos: [b.x, b.y]
  }));

  // 5. 이름, 설명, 카메라 위치 등 메타데이터 조립
  const metadata = {
    name,
    description,
    camera: {
      pos: [canvas.x, canvas.y],
      zoom: canvas.zoom
    },
    block_pos
  };

  // 6. compile/fit 정보 조립 (없으면 기본값 사용)
  const compileObj = compile || {
    optimizer: "adam",
    loss: "sparse_categorical_crossentropy",
    metrics: ["accuracy"]
  };
  const fitObj = fit || {
    epochs: 10,
    batch_size: 128
  };

  // 7. 최종 서버 저장용 포맷 반환
  return {
    version: 1,
    inputs,
    layers,
    compile: compileObj,
    fit: fitObj,
    metadata
  };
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
    california_housing_price: "California Housing Price",
    //custom: "Custom",

    // 기반
    dense: "Dense",
    einsum_dense: "EinsumDense",
    activation: "Activation",
    embedding: "Embedding",
    masking: "Masking",
    identity: "Identity",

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
    zero_padding_3d: "ZeroPadding3D"
  };

  return titleMap[type] || type.replace(/_/g, " ");
}

// 서버에서 받은 데이터를 Svelte store용 blocks 배열로 복원하는 함수
export function restoreBlocksFromServer(data) {
  // blocks 배열이 있으면(새 포맷) blocks 기준으로 복원
  if (data.blocks && Array.isArray(data.blocks)) {
    return data.blocks.map((b) => {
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
      // 데이터셋/커스텀 데이터셋 블록은 getBlockTitleFromType 사용
      let title = (b.title ?? b.type ?? "unknown").replace(/_/g, " ");
      if (b.type === "dataset" || b.type === "custom_dataset") {
        title = getBlockTitleFromType(b.title ?? b.type ?? "unknown");
      }
      return {
        id: typeof b.id === "number" ? b.id : parseInt(b.id, 10),
        type: b.type ?? "unknown",
        title,
        category: b.category ?? "layer", // category 필드 복원
        x,
        y,
        apiData: b.apiData ?? { type: b.type ?? "unknown", options: [] }, // apiData 구조 복원
        parameterChild: b.parameterChild ?? null,
        isSelected: false,
        isDragging: false,
        color: b.color ?? "#f3f6fa",
        isSettingsOpen: false,
        isRunning: false,
        hotkey: null
      };
    });
  }

  // 구버전 포맷 지원 (inputs/layers 분리) - 하위 호환성
  const inputBlocks = (data.inputs || []).map((b) => {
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

    // 입력 블록 복원 - 서버 명세에 맞게 처리
    let blockType, title, color;

    if (b.type === "custom") {
      blockType = "custom_dataset";
      title = "Custom";
      color = "#848284";
    } else {
      blockType = "dataset";
      title = b.type || "unknown";
      color = "#848284";
    }

    return {
      id: typeof b.id === "number" ? b.id : parseInt(b.id, 10),
      type: blockType,
      title: title.replace(/_/g, " "),
      x,
      y,
      category: "input",
      apiData: {
        type: blockType,
        options: b.options
          ? Object.entries(b.options).map(([key, value]) => ({
              key,
              value,
              type: typeof value,
              label: key
            }))
          : []
      },
      parameterChild: null,
      isSelected: false,
      isDragging: false,
      color: color,
      isSettingsOpen: false,
      isRunning: false,
      hotkey: null
    };
  });

  const layerBlocks = (data.layers || []).map((b) => {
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

    // 레이어 블록의 title과 color 복원 - 블록 타입에 따른 적절한 값 설정
    let title = getBlockTitleFromType(b.type ?? "unknown");
    let color = "#f3f6fa"; // 기본 색상(흰색)

    // 블록 타입에 따른 색상 매핑
    const colorMap = {
      //데이터셋 - 진한회색
      mnist: "#848284",
      cifar10: "#848284",
      cifar100: "#848284",
      fashion_mnist: "#848284",
      california_housing_price: "#848284",
      //custom: "#848284",

      //기반 - 초록
      dense: "#16a085",
      einsum_dense: "#16a085",
      activation: "#16a085",
      embedding: "#16a085",
      masking: "#16a085",
      identity: "#16a085",

      //합성곱 -파랑랑
      conv_1d: "#2980b9",
      conv_2d: "#2980b9",
      conv_3d: "#2980b9",
      separable_conv_1d: "#2980b9",
      separable_conv_2d: "#2980b9",
      depthwise_conv_1d: "#2980b9",
      depthwise_conv_2d: "#2980b9",
      conv_1d_transpose: "#2980b9",
      conv_2d_transpose: "#2980b9",
      conv_3d_transpose: "#2980b9",

      //풀링 - 보라
      max_pooling_1d: "#8e44ad",
      max_pooling_2d: "#8e44ad",
      max_pooling_3d: "#8e44ad",
      average_pooling_1d: "#8e44ad",
      average_pooling_2d: "#8e44ad",
      average_pooling_3d: "#8e44ad",
      global_max_pooling_1d: "#8e44ad",
      global_max_pooling_2d: "#8e44ad",
      global_max_pooling_3d: "#8e44ad",
      global_average_pooling_1d: "#8e44ad",
      global_average_pooling_2d: "#8e44ad",
      global_average_pooling_3d: "#8e44ad",

      //정규화 - 빨강
      dropout: "#e74c3c",

      //변환 - 노랑
      reshape: "#f39c12",
      flatten: "#f39c12",
      repeat_vector: "#f39c12",
      permute: "#f39c12",
      cropping_1d: "#f39c12",
      cropping_2d: "#f39c12",
      cropping_3d: "#f39c12",
      up_sampling_1d: "#f39c12",
      up_sampling_2d: "#f39c12",
      up_sampling_3d: "#f39c12",
      zero_padding_1d: "#f39c12",
      zero_padding_2d: "#f39c12",
      zero_padding_3d: "#f39c12"
    };

    if (colorMap[b.type]) {
      color = colorMap[b.type];
    }

    return {
      id: typeof b.id === "number" ? b.id : parseInt(b.id, 10),
      type: b.type ?? "unknown",
      title: title,
      x,
      y,
      category: "layer",
      apiData: {
        type: b.type ?? "unknown",
        options: b.options
          ? Object.entries(b.options).map(([key, value]) => {
              // 배열이면 string으로 변환
              let v = value;
              if (
                [
                  "kernel_size",
                  "strides",
                  "pool_size",
                  "cropping",
                  "padding",
                  "dims",
                  "target_shape"
                ].includes(key) &&
                Array.isArray(value)
              ) {
                v = value.join(",");
              }
              return {
                key,
                value: v,
                type: typeof v,
                label: key
              };
            })
          : []
      },
      parameterChild: null,
      isSelected: false,
      isDragging: false,
      color: color,
      isSettingsOpen: false,
      isRunning: false,
      hotkey: null
    };
  });

  return [...inputBlocks, ...layerBlocks];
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
