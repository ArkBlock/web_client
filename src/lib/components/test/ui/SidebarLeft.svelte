<script>
  // @ts-nocheck
  import { onMount } from "svelte";
  import BlockDetailModal from "./BlockDetailModal.svelte";
  import {
    Database,
    CircuitBoard,
    Cpu,
    Layers,
    Network,
    Shuffle,
    Upload,
    X,
    Github
  } from "@lucide/svelte";
  import NameInputModal from "./NameInputModal.svelte";
  import UploadProgressModal from "./UploadProgressModal.svelte";
  import DeleteConfirmationModal from "./DeleteConfirmationModal.svelte";
  import { uploadCustomDataset, deleteCustomDataset, getCustomDatasets } from "$lib/api/dataset";
  import { browser } from "$app/environment";
  import { getModels } from "$lib/api/model";

  // 카테고리 목록 정의
  const mainCategories = [
    { name: "데이터셋", icon: Database, color: "#848284" },
    { name: "기반", icon: CircuitBoard, color: "#16a085" },
    { name: "합성곱", icon: Cpu, color: "#2980b9" },
    { name: "풀링", icon: Layers, color: "#8e44ad" },
    { name: "정규화", icon: Network, color: "#e74c3c" },
    { name: "변환", icon: Shuffle, color: "#f39c12" },
    { name: "모델", icon: Github, color: "#2ecc71" }
  ];

  // 모달 상태를 관리하는 객체
  let detailModalState = {
    show: false,
    blockInfo: null,
    x: 0,
    y: 0
  };

  let searchTerm = "";
  export let isPanelOpen = browser ? !!localStorage.getItem("editor.sidebar_open") : false;
  export let selectedMainCategory = browser
    ? (localStorage.getItem("editor.sidebar_open") ?? null)
    : null;

  // 파일 업로드 관련 변수
  let uploadedFiles = [];
  let fileInput;
  let nameInputModalOpen = false;
  let nameInputDefault = "";
  let pendingUploadFile = null;
  let uploadModalOpen = false;
  let uploadProgress = { current: 0, size: 0 };
  let uploadError = "";

  // 삭제 확인 모달 상태
  let deleteModalOpen = false;
  let pendingDeleteBlock = null;

  export let isLoggedIn = false;

  let modelBlocks = [];
  let modelDataMap = {};

  // 언더바를 띄어쓰기로 변환하는 함수
  function formatBlockTitle(title) {
    return title.replace(/_/g, " ");
  }

  // 페이지 로드 시 사용자의 업로드된 데이터셋들을 불러오기
  onMount(async () => {
    if (isLoggedIn) {
      try {
        const datasets = await getCustomDatasets();
        console.log("Loaded datasets from server:", datasets);

        const uploadedBlocks = datasets
          .filter((dataset) => dataset.is_uploaded)
          .map((dataset) => ({
            title: formatBlockTitle(dataset.name),
            type: "custom_dataset",
            apiDataTemplate: {
              type: "custom_dataset",
              custom_id: dataset.id,
              options: [
                {
                  key: "fileInfo",
                  label: "Uploaded File",
                  type: "file",
                  value: {
                    name: dataset.name,
                    size: 0, // 서버에서 제공하지 않는 정보
                    content: null
                  }
                }
              ]
            },
            details: {
              description: `업로드된 파일: ${dataset.name}`,
              usage: "모델의 가장 처음에 위치하여 데이터를 제공합니다.",
              parameters: [{ name: "파일명", explanation: dataset.name }]
            },
            category: "dataset",
            isUploadedFile: true,
            datasetId: dataset.id // dataset.id를 사용해야 함 (name이 아님)
          }));

        console.log("Created uploaded blocks:", uploadedBlocks);
        uploadedFiles = uploadedBlocks;
      } catch (err) {
        console.error("Failed to load uploaded datasets:", err);
      }
    }

    // 모델 목록 불러오기 및 데이터 미리 받아오기
    try {
      const models = await getModels();
      modelBlocks = models.map((model) => ({
        id: model.id,
        title: model.data?.metadata?.name || "이름 없는 모델",
        description: model.data?.metadata?.description || "",
        type: "model",
        modelId: model.id
      }));
      // 모델 상세 데이터 미리 받아서 map에 저장
      for (const model of models) {
        modelDataMap[model.id] = model.data;
      }
    } catch (err) {
      console.error("모델 목록 불러오기 실패:", err);
    }
  });

  $: if (searchTerm.trim() !== "") {
    isPanelOpen = true;
    selectedMainCategory = null;
  }

  // 활성화 함수 옵션 목록
  const activationFunctionChoices = [
    "none",
    "celu",
    "elu",
    "exponential",
    "gelu",
    "glu",
    "hard_shrink",
    "hard_sigmoid",
    "hard_silu",
    "hard_tanh",
    "leaky_relu",
    "linear",
    "log_sigmoid",
    "log_softmax",
    "mish",
    "relu",
    "relu6",
    "selu",
    "sigmoid",
    "silu",
    "softmax",
    "soft_shrink",
    "softplus",
    "softsign",
    "sparse_plus",
    "sparsemax",
    "squareplus",
    "tanh",
    "tanh_shrink",
    "threshold"
  ];

  // 블록-카테고리 매핑
  const categoryMap = {
    // 데이터셋
    MNIST: "데이터셋",
    CIFAR10: "데이터셋",
    CIFAR100: "데이터셋",
    Fashion_MNIST: "데이터셋",
    California_Housing_Price: "데이터셋",

    // 기반
    Dense: "기반",
    EinsumDense: "기반",
    Activation: "기반",
    Embedding: "기반",
    Masking: "기반",
    Identity: "기반",

    // 합성곱
    Conv1D: "합성곱",
    Conv2D: "합성곱",
    Conv3D: "합성곱",
    SeparableConv1D: "합성곱",
    SeparableConv2D: "합성곱",
    DepthwiseConv1D: "합성곱",
    DepthwiseConv2D: "합성곱",
    Conv1DTranspose: "합성곱",
    Conv2DTranspose: "합성곱",
    Conv3DTranspose: "합성곱",

    // 풀링
    MaxPooling1D: "풀링",
    MaxPooling2D: "풀링",
    MaxPooling3D: "풀링",
    AveragePooling1D: "풀링",
    AveragePooling2D: "풀링",
    AveragePooling3D: "풀링",
    GlobalMaxPooling1D: "풀링",
    GlobalMaxPooling2D: "풀링",
    GlobalMaxPooling3D: "풀링",
    GlobalAveragePooling1D: "풀링",
    GlobalAveragePooling2D: "풀링",
    GlobalAveragePooling3D: "풀링",

    // 정규화
    Dropout: "정규화",

    // 변환
    Reshape: "변환",
    Flatten: "변환",
    RepeatVector: "변환",
    Permute: "변환",
    Cropping1D: "변환",
    Cropping2D: "변환",
    Cropping3D: "변환",
    UpSampling1D: "변환",
    UpSampling2D: "변환",
    UpSampling3D: "변환",
    ZeroPadding1D: "변환",
    ZeroPadding2D: "변환",
    ZeroPadding3D: "변환"
  };

  const paddingChoices = ["valid", "same"];
  const dataFormatChoices = ["channels_last", "channels_first"];
  const isUseBiasChoices = [true, false];

  // [핵심] 서버 문서 기반 전체 블록 목록
  const availableBlocks = [
    // --- 데이터셋 ---
    {
      title: "MNIST",
      type: "dataset",
      apiDataTemplate: { type: "dataset", options: [] },
      details: {
        description: "손으로 쓴 숫자 이미지 데이터셋 (28x28 픽셀).",
        usage: "모델의 가장 처음에 위치하여 데이터를 제공합니다.",
        parameters: []
      }
    },
    {
      title: "CIFAR10",
      type: "dataset",
      apiDataTemplate: { type: "dataset", options: [] },
      details: {
        description: "10개 클래스로 구성된 32x32 컬러 이미지 데이터셋.",
        usage: "모델의 가장 처음에 위치하여 데이터를 제공합니다.",
        parameters: []
      }
    },
    {
      title: "CIFAR100",
      type: "dataset",
      apiDataTemplate: { type: "dataset", options: [] },
      details: {
        description: "100개 클래스로 구성된 32x32 컬러 이미지 데이터셋.",
        usage: "모델의 가장 처음에 위치하여 데이터를 제공합니다.",
        parameters: []
      }
    },
    {
      title: "Fashion_MNIST",
      type: "dataset",
      apiDataTemplate: { type: "dataset", options: [] },
      details: {
        description: "의류 품목 이미지 데이터셋 (28x28 픽셀).",
        usage: "모델의 가장 처음에 위치하여 데이터를 제공합니다.",
        parameters: []
      }
    },
    {
      title: "California_Housing_Price",
      type: "dataset",
      apiDataTemplate: { type: "dataset", options: [] },
      details: {
        description: "캘리포니아 주택 가격에 대한 테이블 형식 데이터셋.",
        usage: "모델의 가장 처음에 위치하여 데이터를 제공합니다.",
        parameters: []
      }
    },

    // --- 기반 ---
    {
      title: "Dense",
      type: "dense",
      apiDataTemplate: {
        type: "dense",
        options: [
          { key: "units", label: "Units", type: "number", value: 10 },
          {
            key: "activation",
            label: "Activation",
            type: "select",
            value: "relu",
            choices: activationFunctionChoices
          }
        ]
      },
      details: {
        description: "가장 기본적인 완전 연결 신경망 레이어입니다.",
        usage: "특징 추출 후 최종 분류나 회귀 작업에 사용됩니다.",
        parameters: [
          { name: "units", explanation: "출력 뉴런 수." },
          { name: "activation", explanation: "활성화 함수." }
        ]
      }
    },
    {
      title: "EinsumDense",
      type: "einsum_dense",
      apiDataTemplate: {
        type: "einsum_dense",
        options: [
          { key: "equation", label: "Equation", type: "text", value: "ij,jk->ik" },
          { key: "output_shape", label: "Output Shape", type: "text", value: "none" },
          {
            key: "activation",
            label: "Activation",
            type: "select",
            value: "relu",
            choices: activationFunctionChoices
          }
        ]
      },
      details: {
        description: "아인슈타인 표기법으로 복잡한 텐서 연산을 수행합니다.",
        usage: "표준 레이어로 표현하기 어려운 행렬 연산이 필요할 때 사용됩니다.",
        parameters: [
          { name: "equation", explanation: "연산 정의 방정식." },
          { name: "output_shape", explanation: "출력 데이터 모양." },
          { name: "activation", explanation: "활성화 함수." }
        ]
      }
    },
    {
      title: "Activation",
      type: "activation",
      apiDataTemplate: {
        type: "activation",
        options: [
          {
            key: "activation",
            label: "Activation",
            type: "select",
            value: "relu",
            choices: activationFunctionChoices
          }
        ]
      },
      details: {
        description:
          "계산 결과를 명확하게 결정하도록 변환시켜줍니다.\n또한, 활성화는 레이어, 인수를 통해 사용할 수 있습니다.",
        usage: "각 은닉층, 출력층에서 최종 결과 형태를 결정할 때 사용됩니다.",
        parameters: [{ name: "activation", explanation: "활성화 함수." }]
      }
    },
    {
      title: "Embedding",
      type: "embedding",
      apiDataTemplate: {
        type: "embedding",
        options: [
          { key: "input_dim", label: "Input Dim", type: "number", value: 1000 },
          { key: "output_dim", label: "Output Dim", type: "number", value: 64 }
        ]
      },
      details: {
        description: "정수로 인코딩된 단어를 밀집 벡터로 변환합니다.",
        usage: "자연어 처리에서 텍스트를 모델 입력으로 사용할 때 주로 사용됩니다.",
        parameters: [
          { name: "input_dim", explanation: "어휘 사전의 크기." },
          { name: "output_dim", explanation: "임베딩 벡터의 차원." }
        ]
      }
    },
    {
      title: "Masking",
      type: "masking",
      apiDataTemplate: {
        type: "masking",
        options: [{ key: "mask_value", label: "Mask Value", type: "number", value: 0.0 }]
      },
      details: {
        description: "시퀀스 데이터에서 특정 값을 계산에서 제외하도록 마스킹합니다.",
        usage: "가변 길이 시퀀스를 처리할 때 사용됩니다.",
        parameters: [{ name: "mask_value", explanation: "무시할 값. (기본값: 0.0)" }]
      }
    },
    {
      title: "Identity",
      type: "identity",
      apiDataTemplate: { type: "identity", options: [] },
      details: {
        description: "입력받은 데이터를 변경 없이 그대로 출력합니다.",
        usage: "디버깅 또는 복잡한 모델에서 특정 경로를 명시할 때 사용됩니다.",
        parameters: []
      }
    },

    // --- 합성곱 ---
    {
      title: "Conv1D",
      type: "conv_1d",
      apiDataTemplate: {
        type: "conv_1d",
        options: [
          { key: "filters", label: "Filters", type: "number", value: 32 },
          { key: "kernel_size", label: "Kernel Size", type: "number", value: 3 },
          { key: "strides", label: "Strides", type: "number", value: 1 },
          {
            key: "padding",
            label: "Padding",
            type: "select",
            value: "valid",
            choices: paddingChoices.concat("causal")
          },
          {
            key: "data_format",
            label: "Data Format",
            type: "select",
            value: "channels_last",
            choices: dataFormatChoices
          },
          {
            key: "dilation_rate",
            label: "Dilation Rate",
            type: "number",
            value: 1
          },
          {
            key: "groups",
            label: "Groups",
            type: "number",
            value: 1
          },
          {
            key: "activation",
            label: "Activation",
            type: "select",
            value: "relu",
            choices: activationFunctionChoices
          },
          {
            key: "use_bias",
            label: "Use Bias",
            type: "select",
            value: false,
            choices: isUseBiasChoices
          }
        ]
      },
      details: {
        description: "1D 데이터(시계열, 텍스트)에서 지역 패턴을 추출합니다.",
        usage: "NLP, 시계열 분석 등에 사용됩니다.",
        parameters: [
          { name: "filters", explanation: "필터 개수." },
          { name: "kernel_size", explanation: "필터 크기." }
        ]
      }
    },
    {
      title: "Conv2D",
      type: "conv_2d",
      apiDataTemplate: {
        type: "conv_2d",
        options: [
          { key: "filters", label: "Filters", type: "number", value: 32 },
          { key: "kernel_size", label: "Kernel Size", type: "text", value: "3,3" },
          {
            key: "strides",
            label: "Strides",
            type: "text",
            value: "1,1"
          },
          {
            key: "padding",
            label: "Padding",
            type: "select",
            value: "valid",
            choices: paddingChoices
          },
          {
            key: "data_format",
            label: "Data Format",
            type: "select",
            value: "channels_last",
            choices: dataFormatChoices
          },
          {
            key: "dilation_rate",
            label: "Dilation Rate",
            type: "number[]",
            value: [1, 1]
          },
          {
            key: "groups",
            label: "Groups",
            type: "number",
            value: 1
          },
          {
            key: "activation",
            label: "Activation",
            type: "select",
            value: "relu",
            choices: activationFunctionChoices
          },
          {
            key: "use_bias",
            label: "Use Bias",
            type: "select",
            value: false,
            choices: isUseBiasChoices
          }
        ]
      },
      details: {
        description: "2D 데이터(이미지)에서 공간적 특징을 추출합니다.",
        usage: "이미지 분류, 객체 탐지 등 CV의 핵심 레이어입니다.",
        parameters: [
          { name: "filters", explanation: "필터 개수." },
          { name: "kernel_size", explanation: "필터 크기 (가로,세로)." }
        ]
      }
    },
    {
      title: "Conv3D",
      type: "conv_3d",
      apiDataTemplate: {
        type: "conv_3d",
        options: [
          { key: "filters", label: "Filters", type: "number", value: 32 },
          { key: "kernel_size", label: "Kernel Size", type: "text", value: "3,3,3" },
          {
            key: "strides",
            label: "Strides",
            type: "text",
            value: "1,1,1"
          },
          {
            key: "padding",
            label: "Padding",
            type: "select",
            value: "valid",
            choices: paddingChoices
          },
          {
            key: "data_format",
            label: "Data Format",
            type: "select",
            value: "channels_last",
            choices: dataFormatChoices
          },
          {
            key: "dilation_rate",
            label: "Dilation Rate",
            type: "number[]",
            value: [1, 1, 1]
          },
          {
            key: "groups",
            label: "Groups",
            type: "number",
            value: 1
          },
          {
            key: "activation",
            label: "Activation",
            type: "select",
            value: "relu",
            choices: activationFunctionChoices
          },
          {
            key: "use_bias",
            label: "Use Bias",
            type: "select",
            value: false,
            choices: isUseBiasChoices
          }
        ]
      },
      details: {
        description: "3D 데이터(비디오, 의료영상)에서 공간-시간적 특징을 추출합니다.",
        usage: "동작 인식, 3D 객체 분석 등에 사용됩니다.",
        parameters: [
          { name: "filters", explanation: "필터 개수." },
          { name: "kernel_size", explanation: "필터 크기 (깊이,가로,세로)." }
        ]
      }
    },
    {
      title: "SeparableConv1D",
      type: "separable_conv_1d",
      apiDataTemplate: {
        type: "separable_conv_1d",
        options: [
          { key: "filters", label: "Filters", type: "number", value: 32 },
          { key: "kernel_size", label: "Kernel Size", type: "number", value: 3 },
          {
            key: "strides",
            label: "Strides",
            type: "text",
            value: "1,1"
          },
          {
            key: "padding",
            label: "Padding",
            type: "select",
            value: "valid",
            choices: paddingChoices
          },
          {
            key: "data_format",
            label: "Data Format",
            type: "select",
            value: "channels_last",
            choices: dataFormatChoices
          },
          {
            key: "dilation_rate",
            label: "Dilation Rate",
            type: "number",
            value: 1
          },
          { key: "depth_multiplier", label: "Depth Multiplier", type: "number", value: 1 },
          {
            key: "activation",
            label: "Activation",
            type: "select",
            value: "relu",
            choices: activationFunctionChoices
          },
          {
            key: "use_bias",
            label: "Use Bias",
            type: "select",
            value: false,
            choices: isUseBiasChoices
          }
        ]
      },
      details: {
        description: "Conv1D의 계산 효율적인 버전입니다.",
        usage: "경량화 모델이나 모바일 환경에서 사용됩니다.",
        parameters: [
          { name: "filters", explanation: "필터 개수." },
          { name: "depth_multiplier", explanation: "각 입력 채널 당 출력 채널 수." }
        ]
      }
    },
    {
      title: "SeparableConv2D",
      type: "separable_conv_2d",
      apiDataTemplate: {
        type: "separable_conv_2d",
        options: [
          { key: "filters", label: "Filters", type: "number", value: 32 },
          { key: "kernel_size", label: "Kernel Size", type: "text", value: "3,3" },
          {
            key: "strides",
            label: "Strides",
            type: "text",
            value: "1,1"
          },
          {
            key: "padding",
            label: "Padding",
            type: "select",
            value: "valid",
            choices: paddingChoices
          },
          {
            key: "data_format",
            label: "Data Format",
            type: "select",
            value: "channels_last",
            choices: dataFormatChoices
          },
          {
            key: "dilation_rate",
            label: "Dilation Rate",
            type: "number[]",
            value: [1, 1]
          },
          { key: "depth_multiplier", label: "Depth Multiplier", type: "number", value: 1 },
          {
            key: "activation",
            label: "Activation",
            type: "select",
            value: "relu",
            choices: activationFunctionChoices
          },
          {
            key: "use_bias",
            label: "Use Bias",
            type: "select",
            value: false,
            choices: isUseBiasChoices
          }
        ]
      },
      details: {
        description: "Conv2D의 계산 효율적인 버전입니다.",
        usage: "경량화 모델이나 모바일 환경에서 사용됩니다.",
        parameters: [
          { name: "filters", explanation: "필터 개수." },
          { name: "depth_multiplier", explanation: "각 입력 채널 당 출력 채널 수." }
        ]
      }
    },
    {
      title: "DepthwiseConv1D",
      type: "depthwise_conv_1d",
      apiDataTemplate: {
        type: "depthwise_conv_1d",
        options: [
          { key: "kernel_size", label: "Kernel Size", type: "text", value: "3" },
          { key: "strides", label: "Strides", type: "text", value: "1,1" },
          {
            key: "padding",
            label: "Padding",
            type: "select",
            value: "valid",
            choices: paddingChoices
          },
          { key: "depth_multiplier", label: "Depth Multiplier", type: "number", value: 1 },
          {
            key: "data_format",
            label: "Data Format",
            type: "select",
            value: "channels_last",
            choices: dataFormatChoices
          },
          {
            key: "dilation_rate",
            label: "Dilation Rate",
            type: "number",
            value: 1
          },
          {
            key: "activation",
            label: "Activation",
            type: "select",
            value: "relu",
            choices: activationFunctionChoices
          },
          {
            key: "use_bias",
            label: "Use Bias",
            type: "select",
            value: false,
            choices: isUseBiasChoices
          }
        ]
      },
      details: {
        description: "각 입력 채널에 독립적으로 공간적 합성곱을 수행합니다.",
        usage: "효율적인 모델 아키텍처(예: MobileNet)의 구성 요소입니다.",
        parameters: [
          { name: "kernel_size", explanation: "필터 크기." },
          { name: "depth_multiplier", explanation: "각 입력 채널 당 출력 필터 수." }
        ]
      }
    },
    {
      title: "DepthwiseConv2D",
      type: "depthwise_conv_2d",
      apiDataTemplate: {
        type: "depthwise_conv_2d",
        options: [
          { key: "kernel_size", label: "Kernel Size", type: "text", value: "3,3" },
          { key: "strides", label: "Strides", type: "text", value: "1,1" },
          {
            key: "padding",
            label: "Padding",
            type: "select",
            value: "valid",
            choices: paddingChoices
          },
          { key: "depth_multiplier", label: "Depth Multiplier", type: "number", value: 1 },
          {
            key: "data_format",
            label: "Data Format",
            type: "select",
            value: "channels_last",
            choices: dataFormatChoices
          },
          {
            key: "dilation_rate",
            label: "Dilation Rate",
            type: "number[]",
            value: [1, 1]
          },
          {
            key: "activation",
            label: "Activation",
            type: "select",
            value: "relu",
            choices: activationFunctionChoices
          },
          {
            key: "use_bias",
            label: "Use Bias",
            type: "select",
            value: false,
            choices: isUseBiasChoices
          }
        ]
      },
      details: {
        description: "각 입력 채널에 독립적으로 공간적 합성곱을 수행합니다.",
        usage: "효율적인 모델 아키텍처(예: MobileNet)의 구성 요소입니다.",
        parameters: [
          { name: "kernel_size", explanation: "필터 크기." },
          { name: "depth_multiplier", explanation: "각 입력 채널 당 출력 필터 수." }
        ]
      }
    },
    {
      title: "Conv1DTranspose",
      type: "conv_1d_transpose",
      apiDataTemplate: {
        type: "conv_1d_transpose",
        options: [
          { key: "filters", label: "Filters", type: "number", value: 32 },
          { key: "kernel_size", label: "Kernel Size", type: "number", value: 3 },
          {
            key: "strides",
            label: "Strides",
            type: "text",
            value: "1"
          },
          {
            key: "padding",
            label: "Padding",
            type: "select",
            value: "valid",
            choices: paddingChoices
          },
          {
            key: "data_format",
            label: "Data Format",
            type: "select",
            value: "channels_last",
            choices: dataFormatChoices
          },
          {
            key: "dilation_rate",
            label: "Dilation Rate",
            type: "number",
            value: 1
          },
          {
            key: "activation",
            label: "Activation",
            type: "select",
            value: "relu",
            choices: activationFunctionChoices
          },
          {
            key: "use_bias",
            label: "Use Bias",
            type: "select",
            value: false,
            choices: isUseBiasChoices
          }
        ]
      },
      details: {
        description: "Conv1D의 역연산과 유사하며, 업샘플링에 사용됩니다.",
        usage: "생성 모델(GAN) 등에서 데이터 길이를 늘릴 때 사용됩니다.",
        parameters: [
          { name: "filters", explanation: "필터 개수." },
          { name: "kernel_size", explanation: "필터 크기." }
        ]
      }
    },
    {
      title: "Conv2DTranspose",
      type: "conv_2d_transpose",
      apiDataTemplate: {
        type: "conv_2d_transpose",
        options: [
          { key: "filters", label: "Filters", type: "number", value: 32 },
          { key: "kernel_size", label: "Kernel Size", type: "text", value: "3,3" },
          {
            key: "strides",
            label: "Strides",
            type: "text",
            value: "1,1"
          },
          {
            key: "padding",
            label: "Padding",
            type: "select",
            value: "valid",
            choices: paddingChoices
          },
          {
            key: "data_format",
            label: "Data Format",
            type: "select",
            value: "channels_last",
            choices: dataFormatChoices
          },
          {
            key: "dilation_rate",
            label: "Dilation Rate",
            type: "number[]",
            value: [1, 1]
          },
          {
            key: "activation",
            label: "Activation",
            type: "select",
            value: "relu",
            choices: activationFunctionChoices
          },
          {
            key: "use_bias",
            label: "Use Bias",
            type: "select",
            value: false,
            choices: isUseBiasChoices
          }
        ]
      },
      details: {
        description: "Conv2D의 역연산과 유사하며, 업샘플링에 사용됩니다.",
        usage: "생성 모델(GAN), 이미지 분할 등에서 해상도를 높일 때 사용됩니다.",
        parameters: [
          { name: "filters", explanation: "필터 개수." },
          { name: "kernel_size", explanation: "필터 크기." }
        ]
      }
    },
    {
      title: "Conv3DTranspose",
      type: "conv_3d_transpose",
      apiDataTemplate: {
        type: "conv_3d_transpose",
        options: [
          { key: "filters", label: "Filters", type: "number", value: 32 },
          { key: "kernel_size", label: "Kernel Size", type: "text", value: "3,3,3" },
          {
            key: "strides",
            label: "Strides",
            type: "text",
            value: "1,1,1"
          },
          {
            key: "padding",
            label: "Padding",
            type: "select",
            value: "valid",
            choices: paddingChoices
          },
          {
            key: "data_format",
            label: "Data Format",
            type: "select",
            value: "channels_last",
            choices: dataFormatChoices
          },
          {
            key: "dilation_rate",
            label: "Dilation Rate",
            type: "number[]",
            value: [1, 1, 1]
          },
          {
            key: "activation",
            label: "Activation",
            type: "select",
            value: "relu",
            choices: activationFunctionChoices
          },
          {
            key: "use_bias",
            label: "Use Bias",
            type: "select",
            value: false,
            choices: isUseBiasChoices
          }
        ]
      },
      details: {
        description: "Conv3D의 역연산과 유사하며, 업샘플링에 사용됩니다.",
        usage: "3D 생성 모델 등에서 해상도를 높일 때 사용됩니다.",
        parameters: [
          { name: "filters", explanation: "필터 개수." },
          { name: "kernel_size", explanation: "필터 크기." }
        ]
      }
    },

    // --- 풀링 ---
    {
      title: "MaxPooling1D",
      type: "max_pooling_1d",
      apiDataTemplate: {
        type: "max_pooling_1d",
        options: [
          { key: "pool_size", label: "Pool Size", type: "number", value: 2 },
          { key: "strides", label: "Strides", type: "text", value: "2" },
          {
            key: "padding",
            label: "Padding",
            type: "select",
            value: "valid",
            choices: paddingChoices
          },
          {
            key: "data_format",
            label: "Data Format",
            type: "select",
            value: "channels_last",
            choices: dataFormatChoices
          }
        ]
      },
      details: {
        description: "1D 데이터의 차원을 줄이고, 가장 중요한 특징만 남깁니다.",
        usage: "Conv1D 레이어 다음에 사용하여 특징맵 크기를 줄일 때 사용합니다.",
        parameters: [
          { name: "pool_size", explanation: "최댓값을 추출할 영역의 크기." },
          { name: "strides", explanation: "이동 거리. 'none'이면 pool_size와 동일." },
          { name: "padding", explanation: "패딩 방법. 'valid' 또는 'same'." },
          {
            name: "data_format",
            explanation: "데이터 형식. 'channels_last' 또는 'channels_first'."
          }
        ]
      }
    },
    {
      title: "MaxPooling2D",
      type: "max_pooling_2d",
      apiDataTemplate: {
        type: "max_pooling_2d",
        options: [
          { key: "pool_size", label: "Pool Size", type: "text", value: "2,2" },
          { key: "strides", label: "Strides", type: "text", value: "2,2" },
          {
            key: "padding",
            label: "Padding",
            type: "select",
            value: "valid",
            choices: paddingChoices
          },
          {
            key: "data_format",
            label: "Data Format",
            type: "select",
            value: "channels_last",
            choices: dataFormatChoices
          }
        ]
      },
      details: {
        description: "2D 데이터의 차원을 줄이고, 가장 중요한 특징만 남깁니다.",
        usage: "Conv2D 레이어 다음에 사용하여 특징맵 크기를 줄일 때 사용합니다.",
        parameters: [
          { name: "pool_size", explanation: "최댓값을 추출할 영역의 크기." },
          { name: "strides", explanation: "이동 거리. 'none'이면 pool_size와 동일." },
          { name: "padding", explanation: "패딩 방법. 'valid' 또는 'same'." },
          {
            name: "data_format",
            explanation: "데이터 형식. 'channels_last' 또는 'channels_first'."
          }
        ]
      }
    },
    {
      title: "MaxPooling3D",
      type: "max_pooling_3d",
      apiDataTemplate: {
        type: "max_pooling_3d",
        options: [
          { key: "pool_size", label: "Pool Size", type: "text", value: "2,2,2" },
          { key: "strides", label: "Strides", type: "text", value: "2" },
          {
            key: "padding",
            label: "Padding",
            type: "select",
            value: "valid",
            choices: paddingChoices
          },
          {
            key: "data_format",
            label: "Data Format",
            type: "select",
            value: "channels_last",
            choices: dataFormatChoices
          }
        ]
      },
      details: {
        description: "3D 데이터의 차원을 줄이고, 가장 중요한 특징만 남깁니다.",
        usage: "Conv3D 레이어 다음에 사용하여 특징맵 크기를 줄일 때 사용합니다.",
        parameters: [
          { name: "pool_size", explanation: "최댓값을 추출할 영역의 크기." },
          { name: "strides", explanation: "이동 거리. 'none'이면 pool_size와 동일." },
          { name: "padding", explanation: "패딩 방법. 'valid' 또는 'same'." },
          {
            name: "data_format",
            explanation: "데이터 형식. 'channels_last' 또는 'channels_first'."
          }
        ]
      }
    },
    {
      title: "AveragePooling1D",
      type: "average_pooling_1d",
      apiDataTemplate: {
        type: "average_pooling_1d",
        options: [
          { key: "pool_size", label: "Pool Size", type: "text", value: "2" },
          { key: "strides", label: "Strides", type: "text", value: "2" },
          {
            key: "padding",
            label: "Padding",
            type: "select",
            value: "valid",
            choices: paddingChoices
          },
          {
            key: "data_format",
            label: "Data Format",
            type: "select",
            value: "channels_last",
            choices: dataFormatChoices
          }
        ]
      },
      details: {
        description: "1D 데이터의 차원을 줄이고, 특징을 부드럽게 요약합니다.",
        usage: "Conv1D 레이어 다음에 사용하며, MaxPooling보다 덜 공격적입니다.",
        parameters: [
          { name: "pool_size", explanation: "평균을 계산할 영역의 크기." },
          { name: "strides", explanation: "이동 거리. 'none'이면 pool_size와 동일." },
          { name: "padding", explanation: "패딩 방법. 'valid' 또는 'same'." },
          {
            name: "data_format",
            explanation: "데이터 형식. 'channels_last' 또는 'channels_first'."
          }
        ]
      }
    },
    {
      title: "AveragePooling2D",
      type: "average_pooling_2d",
      apiDataTemplate: {
        type: "average_pooling_2d",
        options: [
          { key: "pool_size", label: "Pool Size", type: "text", value: "2,2" },
          { key: "strides", label: "Strides", type: "text", value: "2,2" },
          {
            key: "padding",
            label: "Padding",
            type: "select",
            value: "valid",
            choices: paddingChoices
          },
          {
            key: "data_format",
            label: "Data Format",
            type: "select",
            value: "channels_last",
            choices: dataFormatChoices
          }
        ]
      },
      details: {
        description: "2D 데이터의 차원을 줄이고, 특징을 부드럽게 요약합니다.",
        usage: "Conv2D 레이어 다음에 사용하며, MaxPooling보다 덜 공격적입니다.",
        parameters: [
          { name: "pool_size", explanation: "평균을 계산할 영역의 크기." },
          { name: "strides", explanation: "이동 거리. 'none'이면 pool_size와 동일." },
          { name: "padding", explanation: "패딩 방법. 'valid' 또는 'same'." },
          {
            name: "data_format",
            explanation: "데이터 형식. 'channels_last' 또는 'channels_first'."
          }
        ]
      }
    },
    {
      title: "AveragePooling3D",
      type: "average_pooling_3d",
      apiDataTemplate: {
        type: "average_pooling_3d",
        options: [
          { key: "pool_size", label: "Pool Size", type: "text", value: "2,2,2" },
          { key: "strides", label: "Strides", type: "text", value: "2,2,2" },
          {
            key: "padding",
            label: "Padding",
            type: "select",
            value: "valid",
            choices: paddingChoices
          },
          {
            key: "data_format",
            label: "Data Format",
            type: "select",
            value: "channels_last",
            choices: dataFormatChoices
          }
        ]
      },
      details: {
        description: "3D 데이터의 차원을 줄이고, 특징을 부드럽게 요약합니다.",
        usage: "Conv3D 레이어 다음에 사용하며, MaxPooling보다 덜 공격적입니다.",
        parameters: [
          { name: "pool_size", explanation: "평균을 계산할 영역의 크기." },
          { name: "strides", explanation: "이동 거리. 'none'이면 pool_size와 동일." },
          { name: "padding", explanation: "패딩 방법. 'valid' 또는 'same'." },
          {
            name: "data_format",
            explanation: "데이터 형식. 'channels_last' 또는 'channels_first'."
          }
        ]
      }
    },
    {
      title: "GlobalMaxPooling1D",
      type: "global_max_pooling_1d",
      apiDataTemplate: {
        type: "global_max_pooling_1d",
        options: [
          {
            key: "data_format",
            label: "Data Format",
            type: "select",
            value: "channels_last",
            choices: dataFormatChoices
          },
          {
            key: "keepdims",
            label: "Keep Dims",
            type: "select",
            value: false,
            choices: [true, false]
          }
        ]
      },
      details: {
        description: "각 특징 채널 전체에서 가장 큰 값을 추출하여 하나의 값으로 만듭니다.",
        usage: "Flatten 대신 사용되어 파라미터 수를 줄이고 과적합을 방지합니다.",
        parameters: [
          {
            name: "data_foramt",
            explanation: "데이터 형식. 'channels_last' 또는 'channels_first'."
          },
          { name: "keepdims", explanation: "True일 경우, 공간 차원을 크기 1로 유지." }
        ]
      }
    },
    {
      title: "GlobalMaxPooling2D",
      type: "global_max_pooling_2d",
      apiDataTemplate: {
        type: "global_max_pooling_2d",
        options: [
          {
            key: "data_format",
            label: "Data Format",
            type: "select",
            value: "channels_last",
            choices: dataFormatChoices
          },
          {
            key: "keepdims",
            label: "Keep Dims",
            type: "select",
            value: false,
            choices: [true, false]
          }
        ]
      },
      details: {
        description: "각 특징 채널 전체에서 가장 큰 값을 추출하여 하나의 값으로 만듭니다.",
        usage: "Flatten 대신 사용되어 파라미터 수를 줄이고 과적합을 방지합니다.",
        parameters: [
          {
            name: "data_foramt",
            explanation: "데이터 형식. 'channels_last' 또는 'channels_first'."
          },
          { name: "keepdims", explanation: "True일 경우, 공간 차원을 크기 1로 유지." }
        ]
      }
    },

    {
      title: "GlobalMaxPooling3D",
      type: "global_max_pooling_3d",
      apiDataTemplate: {
        type: "global_max_pooling_3d",
        options: [
          {
            key: "data_format",
            label: "Data Format",
            type: "select",
            value: "channels_last",
            choices: dataFormatChoices
          },
          {
            key: "keepdims",
            label: "Keep Dims",
            type: "select",
            value: false,
            choices: [true, false]
          }
        ]
      },
      details: {
        description: "각 특징 채널 전체에서 가장 큰 값을 추출하여 하나의 값으로 만듭니다.",
        usage: "Flatten 대신 사용되어 파라미터 수를 줄이고 과적합을 방지합니다.",
        parameters: [
          {
            name: "data_foramt",
            explanation: "데이터 형식. 'channels_last' 또는 'channels_first'."
          },
          { name: "keepdims", explanation: "True일 경우, 공간 차원을 크기 1로 유지." }
        ]
      }
    },
    {
      title: "GlobalAveragePooling1D",
      type: "global_average_pooling_1d",
      apiDataTemplate: {
        type: "global_average_pooling_1d",
        options: [
          {
            key: "data_format",
            label: "Data Format",
            type: "select",
            value: "channels_last",
            choices: dataFormatChoices
          },
          {
            key: "keepdims",
            label: "Keep Dims",
            type: "select",
            value: false,
            choices: [true, false]
          }
        ]
      },
      details: {
        description: "각 특징 채널 전체의 평균 값을 추출하여 하나의 값으로 만듭니다.",
        usage: "Flatten 대신 사용되어 파라미터 수를 줄이고 과적합을 방지합니다.",
        parameters: [
          {
            name: "data_foramt",
            explanation: "데이터 형식. 'channels_last' 또는 'channels_first'."
          },
          { name: "keepdims", explanation: "True일 경우, 공간 차원을 크기 1로 유지." }
        ]
      }
    },
    {
      title: "GlobalAveragePooling2D",
      type: "global_average_pooling_2d",
      apiDataTemplate: {
        type: "global_average_pooling_2d",
        options: [
          {
            key: "data_format",
            label: "Data Format",
            type: "select",
            value: "channels_last",
            choices: dataFormatChoices
          },
          {
            key: "keepdims",
            label: "Keep Dims",
            type: "select",
            value: false,
            choices: [true, false]
          }
        ]
      },
      details: {
        description: "각 특징 채널 전체의 평균 값을 추출하여 하나의 값으로 만듭니다.",
        usage: "Flatten 대신 사용되어 파라미터 수를 줄이고 과적합을 방지합니다.",
        parameters: [
          {
            name: "data_format",
            explanation: "데이터 형식. 'channels_last' 또는 'channels_first'."
          },
          { name: "keepdims", explanation: "True일 경우, 공간 차원을 크기 1로 유지." }
        ]
      }
    },
    {
      title: "GlobalAveragePooling3D",
      type: "global_average_pooling_3d",
      apiDataTemplate: {
        type: "global_average_pooling_3d",
        options: [
          {
            key: "data_format",
            label: "Data Format",
            type: "select",
            value: "channels_last",
            choices: dataFormatChoices
          },
          {
            key: "keepdims",
            label: "Keep Dims",
            type: "select",
            value: false,
            choices: [true, false]
          }
        ]
      },
      details: {
        description: "각 특징 채널 전체의 평균 값을 추출하여 하나의 값으로 만듭니다.",
        usage: "Flatten 대신 사용되어 파라미터 수를 줄이고 과적합을 방지합니다.",
        parameters: [
          {
            name: "data_format",
            explanation: "데이터 형식. 'channels_last' 또는 'channels_first'."
          },
          { name: "keepdims", explanation: "True일 경우, 공간 차원을 크기 1로 유지." }
        ]
      }
    },

    // --- 정규화 ---
    {
      title: "Dropout",
      type: "dropout",
      apiDataTemplate: {
        type: "dropout",
        options: [
          { key: "rate", label: "Rate", type: "number", value: 0.5 },
          { key: "seed", label: "Seed", type: "number", value: 0 }
          //{ key: "noise_shape", label: "Noise Shape", type: "number[]", value: [1, 1, 1] }
        ]
      },
      details: {
        description: "학습 중에 일부 뉴런을 무작위로 비활성화하여 과적합을 방지합니다.",
        usage: "주로 Dense 레이어나 Convolutional 레이어 다음에 위치합니다.",
        parameters: [
          { name: "rate", explanation: "비활성화할 뉴런의 비율 (0과 1 사이)." },
          { name: "seed", explanation: "재현성을 위한 난수 시드값." }
          //{ name: "noise_shape", explanation: "노이즈 형태. (예: [1, 1, 1])" }
        ]
      }
    },

    // --- 변환 ---
    {
      title: "Flatten",
      type: "flatten",
      apiDataTemplate: { type: "flatten", options: [] },
      details: {
        description: "다차원 입력을 1차원 벡터로 변환합니다.",
        usage: "합성곱/풀링 레이어에서 Dense 레이어로 전환하기 직전에 사용됩니다.",
        parameters: []
      }
    },
    {
      title: "Reshape",
      type: "reshape",
      apiDataTemplate: {
        type: "reshape",
        options: [{ key: "target_shape", label: "Target Shape", type: "text", value: "28,28" }]
      },
      details: {
        description: "입력 텐서의 형태를 지정된 형태로 바꿉니다.",
        usage: "데이터의 차원 구조를 특정 레이어의 입력 요구사항에 맞게 변경할 때 사용됩니다.",
        parameters: [{ name: "target_shape", explanation: "변경할 목표 형태. (예: 28,28)" }]
      }
    },
    {
      title: "Permute",
      type: "permute",
      apiDataTemplate: {
        type: "permute",
        options: [{ key: "dims", label: "Dims", type: "text", value: "2,1" }]
      },
      details: {
        description: "주어진 패턴에 따라 입력 텐서의 차원을 재배열합니다.",
        usage: "RNN과 Conv 레이어를 함께 사용할 때 등 차원 순서 변경이 필요할 때 사용됩니다.",
        parameters: [{ name: "dims", explanation: "재배열할 차원의 패턴. (예: 2,1)" }]
      }
    },
    {
      title: "RepeatVector",
      type: "repeat_vector",
      apiDataTemplate: {
        type: "repeat_vector",
        options: [{ key: "n", label: "n", type: "number", value: 2 }]
      },
      details: {
        description: "입력을 n번 반복합니다.",
        usage: "Sequence-to-sequence 모델의 인코더와 디코더를 연결할 때 사용됩니다.",
        parameters: [{ name: "n", explanation: "반복할 횟수." }]
      }
    },
    {
      title: "Cropping1D",
      type: "cropping_1d",
      apiDataTemplate: {
        type: "cropping_1d",
        options: [{ key: "cropping", label: "Cropping", type: "text", value: "1,1" }]
      },
      details: {
        description: "1D 입력(시퀀스)의 가장자리를 잘라냅니다.",
        usage: "특징 맵의 크기를 조절할 때 사용됩니다.",
        parameters: [
          { name: "cropping", explanation: "잘라낼 크기. ((top, bottom), (left, right))" }
        ]
      }
    },
    {
      title: "Cropping2D",
      type: "cropping_2d",
      apiDataTemplate: {
        type: "cropping_2d",
        options: [
          { key: "cropping", label: "Cropping", type: "text", value: "1,1" },
          {
            key: "data_format",
            label: "Data Format",
            type: "select",
            value: "channels_last",
            choices: dataFormatChoices
          }
        ]
      },
      details: {
        description: "2D 입력(이미지)의 가장자리를 잘라냅니다.",
        usage: "특징 맵의 크기를 조절할 때 사용됩니다.",
        parameters: [
          { name: "cropping", explanation: "잘라낼 크기. ((top, bottom), (left, right))" },
          {
            name: "data_format",
            explanation: "데이터 형식. 'channels_last' 또는 'channels_first'."
          }
        ]
      }
    },
    {
      title: "Cropping3D",
      type: "cropping_3d",
      apiDataTemplate: {
        type: "cropping_3d",
        options: [
          { key: "cropping", label: "Cropping", type: "text", value: "1,1,1" },
          {
            key: "data_format",
            label: "Data Format",
            type: "select",
            value: "channels_last",
            choices: dataFormatChoices
          }
        ]
      },
      details: {
        description: "3D 입력(비디오)의 가장자리를 잘라냅니다.",
        usage: "특징 맵의 크기를 조절할 때 사용됩니다.",
        parameters: [
          {
            name: "cropping",
            explanation: "잘라낼 크기. ((top, bottom), (left, right), (front, back))"
          },
          {
            name: "data_format",
            explanation: "데이터 형식. 'channels_last' 또는 'channels_first'."
          }
        ]
      }
    },
    {
      title: "UpSampling1D",
      type: "up_sampling_1d",
      apiDataTemplate: {
        type: "up_sampling_1d",
        options: [{ key: "size", label: "Size", type: "text", value: 2 }]
      },
      details: {
        description: "1D 입력의 시퀀스를 반복하여 업샘플링합니다.",
        usage: "생성 모델이나 시퀀스 데이터에서 해상도를 높일 때 사용됩니다.",
        parameters: [{ name: "size", explanation: "업샘플링 비율." }]
      }
    },
    {
      title: "UpSampling2D",
      type: "up_sampling_2d",
      apiDataTemplate: {
        type: "up_sampling_2d",
        options: [
          { key: "size", label: "Size", type: "text", value: [2, 2] },
          {
            key: "data_format",
            label: "Data Format",
            type: "select",
            value: "channels_last",
            choices: dataFormatChoices
          },
          {
            key: "interpolation",
            label: "Interpolation",
            type: "select",
            value: "nearest",
            choices: ["nearest", "bicubic", "bilinear", "lanczos3", "lanczos5"]
          }
        ]
      },
      details: {
        description: "2D 입력의 행과 열을 반복하여 업샘플링합니다.",
        usage: "생성 모델이나 이미지 분할에서 해상도를 높일 때 사용됩니다.",
        parameters: [
          { name: "size", explanation: "업샘플링 비율." },
          {
            name: "data_format",
            explanation: "데이터 형식. 'channels_last' 또는 'channels_first'."
          },
          { name: "interpolation", explanation: "보간 방법." }
        ]
      }
    },
    {
      title: "UpSampling3D",
      type: "up_sampling_3d",
      apiDataTemplate: {
        type: "up_sampling_3d",
        options: [
          { key: "size", label: "Size", type: "text", value: [2, 2, 2] },
          {
            key: "data_format",
            label: "Data Format",
            type: "select",
            value: "channels_last",
            choices: dataFormatChoices
          }
        ]
      },
      details: {
        description: "3D 입력의 깊이, 행과 열을 반복하여 업샘플링합니다.",
        usage: "생성 모델이나 비디오 데이터에서 해상도를 높일 때 사용됩니다.",
        parameters: [
          { name: "size", explanation: "업샘플링 비율." },
          {
            name: "data_format",
            explanation: "데이터 형식. 'channels_last' 또는 'channels_first'."
          }
        ]
      }
    },
    {
      title: "ZeroPadding1D",
      type: "zero_padding_1d",
      apiDataTemplate: {
        type: "zero_padding_1d",
        options: [
          { key: "padding", label: "Padding", type: "text", value: 1 },
          {
            key: "data_format",
            label: "Data Format",
            type: "select",
            value: "channels_last",
            choices: dataFormatChoices
          }
        ]
      },
      details: {
        description: "1D 입력의 가장자리에 0으로 채워진 패딩을 추가합니다.",
        usage: "합성곱 연산 후에도 특징 맵의 크기를 유지하고 싶을 때 사용됩니다.",
        parameters: [
          { name: "padding", explanation: "패딩 크기. (left, right)" },
          {
            name: "data_format",
            explanation: "데이터 형식. 'channels_last' 또는 'channels_first'."
          }
        ]
      }
    },
    {
      title: "ZeroPadding2D",
      type: "zero_padding_2d",
      apiDataTemplate: {
        type: "zero_padding_2d",
        options: [
          { key: "padding", label: "Padding", type: "text", value: [1, 1] },
          {
            key: "data_format",
            label: "Data Format",
            type: "select",
            value: "channels_last",
            choices: dataFormatChoices
          }
        ]
      },
      details: {
        description: "2D 입력의 가장자리에 0으로 채워진 패딩을 추가합니다.",
        usage: "합성곱 연산 후에도 특징 맵의 크기를 유지하고 싶을 때 사용됩니다.",
        parameters: [
          { name: "padding", explanation: "패딩 크기. ((top, bottom), (left, right))" },
          {
            name: "data_format",
            explanation: "데이터 형식. 'channels_last' 또는 'channels_first'."
          }
        ]
      }
    },
    {
      title: "ZeroPadding3D",
      type: "zero_padding_3d",
      apiDataTemplate: {
        type: "zero_padding_3d",
        options: [
          { key: "padding", label: "Padding", type: "text", value: [1, 1, 1] },
          {
            key: "data_format",
            label: "Data Format",
            type: "select",
            value: "channels_last",
            choices: dataFormatChoices
          }
        ]
      },
      details: {
        description: "3D 입력의 가장자리에 0으로 채워진 패딩을 추가합니다.",
        usage: "합성곱 연산 후에도 특징 맵의 크기를 유지하고 싶을 때 사용됩니다.",
        parameters: [
          { name: "padding", explanation: "패딩 크기. (left, right, depth)" },
          {
            name: "data_format",
            explanation: "데이터 형식. 'channels_last' 또는 'channels_first'."
          }
        ]
      }
    }
  ].map((b) => {
    const category = b.type === "dataset" || b.type === "custom_dataset" ? "dataset" : "layer";
    return { ...b, category: category };
  });

  function handleCategoryClick(categoryName) {
    if (isPanelOpen && selectedMainCategory === categoryName) {
      isPanelOpen = false;
      selectedMainCategory = null;

      if (browser) {
        localStorage.removeItem("editor.sidebar_open");
      }
    } else {
      selectedMainCategory = categoryName;
      isPanelOpen = true;
      searchTerm = "";

      if (browser) {
        localStorage.setItem("editor.sidebar_open", selectedMainCategory);
      }
    }
  }

  $: filteredBlocks = availableBlocks.filter((block) => {
    const isSearching = searchTerm.trim() !== "";
    if (isSearching) {
      return block.title.toLowerCase().includes(searchTerm.trim().toLowerCase());
    } else {
      if (!isPanelOpen) return false;
      const myCategory = categoryMap[block.title];
      return myCategory === selectedMainCategory;
    }
  });

  // 업로드된 파일 블록과 기본 블록을 합쳐서 표시
  $: allBlocks =
    selectedMainCategory === "데이터셋"
      ? [...filteredBlocks, ...uploadedFiles]
      : selectedMainCategory === "모델"
        ? modelBlocks
        : filteredBlocks;

  function handleDragStart(e, blockInfo) {
    const dragData = {
      title: blockInfo.title,
      category: blockInfo.category,
      apiDataTemplate: JSON.parse(JSON.stringify(blockInfo.apiDataTemplate))
    };
    e.dataTransfer.setData("application/json", JSON.stringify(dragData));
    e.dataTransfer.effectAllowed = "copy";
  }

  function openDetailModal(event, blockInfo) {
    event.preventDefault();
    event.stopPropagation();
    const rect = event.currentTarget.getBoundingClientRect();

    // 모달 크기 (고정값)
    const modalWidth = 350;
    const modalHeight = 350; // 높이를 더 크게 설정

    // 화면 크기
    const screenWidth = window.innerWidth;
    const screenHeight = window.innerHeight;

    // 기본 위치 (버튼 오른쪽)
    let x = rect.right + 10;
    let y = rect.top;

    // 오른쪽으로 넘어가는 경우 왼쪽에 표시
    if (x + modalWidth > screenWidth - 20) {
      x = rect.left - modalWidth - 10;
    }

    // 아래로 넘어가는 경우 위에 표시 (더 큰 여백 확보)
    if (y + modalHeight > screenHeight - 150) {
      // 하단 여백 150px 확보
      y = rect.bottom - modalHeight;
    }

    // 위로도 넘어가는 경우 최소값으로 조정
    if (y < 20) {
      y = 20;
    }

    // 왼쪽으로도 넘어가는 경우 최소값으로 조정
    if (x < 20) {
      x = 20;
    }

    // 사이드바가 열려있을 때 사이드바 영역을 피해서 표시
    if (isPanelOpen && x < 400) {
      x = 420; // 사이드바 너비 + 여백
    }

    // 최종적으로 화면 밖으로 나가지 않도록 한 번 더 체크
    if (y + modalHeight > screenHeight - 50) {
      y = screenHeight - modalHeight - 50;
    }

    // 블록이 화면 하단에 가까우면 모달을 위쪽에 표시
    if (rect.bottom > screenHeight * 0.7) {
      y = rect.top - modalHeight - 10;
    }

    detailModalState = {
      show: true,
      blockInfo: blockInfo,
      x: x,
      y: y
    };
  }

  function closeDetailModal() {
    detailModalState = { ...detailModalState, show: false };
  }

  // 파일 업로드 처리 함수
  function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    // zip 파일만 허용
    if (!file.name.toLowerCase().endsWith(".zip")) {
      alert("ZIP 파일만 업로드 가능합니다.");
      return;
    }

    // 모달로 이름 입력 받기 준비
    nameInputDefault = file.name.replace(/\.zip$/i, "");
    pendingUploadFile = file;
    nameInputModalOpen = true;
    if (fileInput) fileInput.value = "";
  }

  async function startFileUploadWithModal(name, file) {
    uploadModalOpen = true;
    uploadProgress = { current: 0, size: 0 };
    uploadError = "";
    try {
      const datasetId = await uploadCustomDataset(name, file, (current, size) => {
        uploadProgress = { current, size };
      });
      // 업로드 성공 시 블록 추가 (이미 추가된 경우 중복 방지)
      if (!uploadedFiles.some((f) => f.title === name)) {
        const newFileBlock = {
          title: name,
          type: "custom_dataset",
          apiDataTemplate: {
            type: "custom_dataset",
            custom_id: datasetId,
            options: [
              {
                key: "fileInfo",
                label: "Uploaded File",
                type: "file",
                value: {
                  name: file.name,
                  size: file.size,
                  content: null
                }
              }
            ]
          },
          details: {
            description: `업로드된 파일: ${file.name}`,
            usage: "모델의 가장 처음에 위치하여 데이터를 제공합니다.",
            parameters: [{ name: "파일명", explanation: file.name }]
          },
          category: "dataset",
          isUploadedFile: true,
          datasetId: datasetId
        };
        uploadedFiles = [...uploadedFiles, newFileBlock];
      }
      uploadModalOpen = false;
    } catch (err) {
      uploadError = err?.message || "업로드 실패";
    }
  }

  function handleNameInputConfirm(event) {
    const customName = event.detail.name;
    if (!customName || !customName.trim() || !pendingUploadFile) {
      nameInputModalOpen = false;
      pendingUploadFile = null;
      return;
    }
    const file = pendingUploadFile;
    nameInputModalOpen = false;
    pendingUploadFile = null;
    startFileUploadWithModal(customName.trim(), file);
  }
  function handleNameInputCancel() {
    nameInputModalOpen = false;
    pendingUploadFile = null;
  }

  // 파일 업로드 버튼 클릭 처리
  function triggerFileUpload() {
    if (fileInput) {
      fileInput.click();
    }
  }

  function showDeleteConfirmation(blockInfo) {
    pendingDeleteBlock = blockInfo;
    deleteModalOpen = true;
  }

  async function confirmDelete() {
    if (!pendingDeleteBlock) return;

    const fileToDelete = uploadedFiles.find((f) => f.title === pendingDeleteBlock.title);
    console.log("Attempting to delete block:", pendingDeleteBlock);
    console.log("Found file to delete:", fileToDelete);

    if (fileToDelete && fileToDelete.datasetId) {
      try {
        console.log("Deleting dataset with ID:", fileToDelete.datasetId);
        await deleteCustomDataset(fileToDelete.datasetId);
        uploadedFiles = uploadedFiles.filter((f) => f.title !== pendingDeleteBlock.title);
        console.log("사용자 데이터셋 삭제 ㅇㅋ");
      } catch (err) {
        // 더 자세한 에러 메시지 표시
        let errorMessage = "서버에서 데이터셋 삭제에 실패했습니다.";
        if (err instanceof Error) {
          errorMessage += `\n\n에러 상세: ${err.message}`;
        }
        alert(errorMessage);
      }
    } else {
      console.log("사용자 데이터셋 삭제 실패: No datasetId found, removing from local list only");
      // datasetId가 없는 경우 로컬에서만 삭제
      uploadedFiles = uploadedFiles.filter((f) => f.title !== pendingDeleteBlock.title);
    }

    // 모달 닫기
    deleteModalOpen = false;
    pendingDeleteBlock = null;
  }

  function cancelDelete() {
    deleteModalOpen = false;
    pendingDeleteBlock = null;
  }

  function handleModelDragStart(e, modelBlock) {
    // dragstart는 동기여야 하므로, 미리 받아둔 데이터 사용
    const modelData = modelDataMap[modelBlock.modelId];
    if (!modelData) {
      alert("모델 정보를 불러오지 못했습니다.");
      return;
    }
    const dragData = {
      type: "model",
      modelId: modelBlock.modelId,
      modelData: modelData
    };
    e.dataTransfer.setData("application/json", JSON.stringify(dragData));
    e.dataTransfer.effectAllowed = "copy";
  }
</script>

<div role="presentation" class="sidebar" class:open={isPanelOpen} on:mouseleave={closeDetailModal}>
  <div class="category-nav">
    {#each mainCategories as category (category.name)}
      <button
        class="nav-button"
        class:active={selectedMainCategory === category.name}
        on:click={() => handleCategoryClick(category.name)}
        title={category.name}
      >
        <svelte:component this={category.icon} size={24} />
        <span class="nav-label">{category.name}</span>
      </button>
    {/each}
  </div>

  {#if isPanelOpen}
    <div class="main-content">
      <div class="main-header">
        <h3 class="category-title">
          {#if searchTerm.trim() !== ""}
            검색 결과
          {:else}
            {selectedMainCategory}
          {/if}
        </h3>
      </div>
      <div class="search-container">
        <input type="text" placeholder="블록 검색" bind:value={searchTerm} class="search-input" />
      </div>

      {#if selectedMainCategory === "데이터셋"}
        <div class="upload-container">
          <button
            class="upload-button"
            on:click={isLoggedIn ? triggerFileUpload : null}
            disabled={!isLoggedIn}
            style:background-color={!isLoggedIn ? "#ccc" : undefined}
            style:cursor={!isLoggedIn ? "not-allowed" : undefined}
          >
            <Upload size={16} />
            <span>파일 업로드</span>
          </button>
          {#if isLoggedIn}
            <input
              bind:this={fileInput}
              type="file"
              accept="application/zip"
              on:change={handleFileUpload}
              style="display: none;"
            />
          {/if}
        </div>
      {/if}

      <div class="block-list-container">
        {#each allBlocks as blockInfo (blockInfo.title)}
          {#if selectedMainCategory === "모델"}
            <div
              role="presentation"
              class="block-item"
              draggable="true"
              on:dragstart={(e) => handleModelDragStart(e, blockInfo)}
              style="--block-color: #2ecc71"
            >
              <div class="block-item-title-wrapper">
                <div class="block-title">{blockInfo.title}</div>
              </div>
              <button class="help-button" on:click={(e) => openDetailModal(e, blockInfo)}>
                ?
              </button>
            </div>
          {:else}
            <div
              role="presentation"
              class="block-item"
              draggable="true"
              on:dragstart={(e) => handleDragStart(e, blockInfo)}
              style="--block-color: {mainCategories.find(
                (c) =>
                  c.name === categoryMap[blockInfo.title] ||
                  (blockInfo.isUploadedFile && c.name === '데이터셋')
              )?.color || '#7f8c8d'}"
            >
              <div class="block-item-title-wrapper">
                <div class="block-title">{formatBlockTitle(blockInfo.title)}</div>
              </div>
              {#if blockInfo.isUploadedFile}
                <button
                  class="delete-block-btn"
                  title="삭제"
                  on:click={() => showDeleteConfirmation(blockInfo)}><X /></button
                >
              {:else}
                <button class="help-button" on:click={(e) => openDetailModal(e, blockInfo)}>
                  ?
                </button>
              {/if}
            </div>
          {/if}
        {/each}
      </div>
    </div>
  {/if}
</div>

{#if detailModalState.show}
  <BlockDetailModal
    blockInfo={detailModalState.blockInfo}
    x={detailModalState.x}
    y={detailModalState.y}
    on:close={closeDetailModal}
  />
{/if}

<NameInputModal
  open={nameInputModalOpen}
  defaultValue={nameInputDefault}
  on:confirm={handleNameInputConfirm}
  on:cancel={handleNameInputCancel}
/>

<UploadProgressModal
  open={uploadModalOpen}
  progress={uploadProgress}
  error={uploadError}
  on:close={() => {
    uploadModalOpen = false;
    uploadError = "";
  }}
/>

<DeleteConfirmationModal
  open={deleteModalOpen}
  title="데이터셋 삭제"
  message="정말 이 데이터셋을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다."
  on:confirm={confirmDelete}
  on:cancel={cancelDelete}
/>

<style>
  .sidebar {
    width: 80px;
    height: 100%;
    background-color: #ffffff;
    border-right: 1px solid #e9ecef;
    display: flex;
    transition: width 0.3s ease-in-out;
    position: relative;
    z-index: 100;
  }
  .sidebar.open {
    width: 400px;
    min-width: unset;
  }
  .category-nav {
    width: 90px;
    background-color: #f8f9fa;
    padding: 16px 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    border-right: 1px solid #e9ecef;
    flex-shrink: 0;
  }
  .nav-button {
    width: 75px;
    height: 80px;
    border-radius: 12px;
    border: none;
    background-color: transparent;
    color: #7f878f;
    cursor: pointer;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 5px;
    transition: all 0.2s;
  }
  .nav-button:hover {
    background-color: #e9ecef;
    color: #495057;
  }
  .nav-button.active {
    background-color: #3498db;
    color: white;
  }
  .nav-label {
    font-size: 13px;
    font-weight: 530;
    margin-top: 2px;
  }
  /* 사이드바 사이즈 조정 */
  .main-content {
    flex-grow: 1;
    display: flex;
    flex-direction: column;
    padding: 16px;
    gap: 16px;
    overflow: hidden;
    width: auto;
    min-width: 320px;
    flex-shrink: 0;
  }
  .main-header {
    flex-shrink: 0;
  }
  .category-title {
    font-size: 1.4rem;
    font-weight: 600;
    color: #2c3e50;
    margin: 0;
  }
  .search-container {
    position: relative;
    flex-shrink: 0;
  }
  .search-input {
    width: 100%;
    box-sizing: border-box;
    padding: 10px 16px;
    border: 1px solid #dee2e6;
    border-radius: 8px;
    font-size: 1rem;
    background-color: #f1f3f5;
    transition: all 0.2s;
  }
  .search-input:focus {
    outline: none;
    background-color: #fff;
    border-color: #3498db;
    box-shadow: 0 0 0 3px rgba(52, 152, 219, 0.15);
  }

  .upload-container {
    flex-shrink: 0;
    margin-bottom: 8px;
  }

  .upload-button {
    width: 100%;
    padding: 10px 16px;
    background-color: #3498db;
    color: white;
    border: none;
    border-radius: 8px;
    font-size: 0.9rem;
    font-weight: 500;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    transition: all 0.2s;
  }

  .upload-button:hover {
    background-color: #2980b9;
    transform: translateY(-1px);
  }

  .upload-button:active {
    transform: translateY(0);
  }
  .block-list-container {
    flex-grow: 1;
    overflow-y: auto;
    padding-right: 8px;
  }
  .block-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    background-color: #ffffff;
    border: 1px solid #e0e6ed;
    border-left: 5px solid var(--block-color);
    border-radius: 8px;
    padding: 12px 16px;
    cursor: grab;
    transition: all 0.2s ease-in-out;
    margin-bottom: 12px;
    gap: 8px;
  }
  .block-item:hover {
    border-color: var(--block-color);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
    transform: translateY(-2px);
  }
  .block-item-title-wrapper {
    flex: 1 1 auto;
    min-width: 0;
  }
  .block-title {
    font-weight: 600;
    color: #2c3e50;
    font-size: 1rem;
    word-break: break-word;
    white-space: normal;
  }
  .help-button {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    border: 1px solid #ced4da;
    background-color: #f1f3f5;
    color: #868e96;
    font-weight: bold;
    font-size: 0.9rem;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: all 0.2s;
    flex-shrink: 0;
    margin-left: 8px;
  }
  .help-button:hover {
    background-color: #e9ecef;
    border-color: #adb5bd;
    color: #495057;
  }
  .delete-block-btn {
    width: 20px;
    height: 20px;
    border-radius: 50%;
    border: 1px solid #e57373;
    background-color: #fff0f0;
    color: #e74c3c;
    font-weight: bold;
    font-size: 1.1rem;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: all 0.2s;
    flex-shrink: 0;
    margin-left: 8px;
  }
  .delete-block-btn:hover {
    background-color: #ffeaea;
    border-color: #e74c3c;
    color: #c0392b;
  }
</style>
