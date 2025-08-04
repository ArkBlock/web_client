// 블럭 옵션 관련 상수 및 배열

export const activationFunctionChoices = [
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
export const paddingChoices = ["valid", "same"];
export const dataFormatChoices = ["channels_last", "channels_first"];
export const isUseBiasChoices = [true, false];

const categoryMap = Object.assign({
  MNIST: "데이터셋",
  CIFAR10: "데이터셋",
  CIFAR100: "데이터셋",
  Fashion_MNIST: "데이터셋",

  Dense: "기반",
  EinsumDense: "기반",
  Activation: "기반",
  Embedding: "기반",
  Masking: "기반",
  Identity: "기반",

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

  Dropout: "정규화",
  BatchNormalization: "정규화",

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
  ZeroPadding3D: "변환",

  SimpleRNN: "순환",
  LSTM: "순환"
});

// 기존 availableBlocks 배열을 _availableBlocks로 변경
const _availableBlocks = [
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

  // --- 기반 ---
  {
    title: "Dense",
    type: "dense",
    apiDataTemplate: {
      type: "dense",
      options: [
        {
          key: "units",
          label: "Units",
          type: "text",
          value: 10,
          filter: "onlyNumbers",
          min: 1,
          max: 10000
        },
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
        {
          key: "equation",
          label: "Equation",
          type: "text",
          value: "ij,jk->ik",
          filter: "englishAndSymbols"
        },
        {
          key: "output_shape",
          label: "Output Shape",
          type: "text",
          value: "none",
          filter: "onlyEnglish"
        },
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
        { key: "input_dim", label: "Input Dim", type: "text", value: 1000, filter: "onlyNumbers" },
        { key: "output_dim", label: "Output Dim", type: "text", value: 64, filter: "onlyNumbers" }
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
      options: [
        {
          key: "mask_value",
          label: "Mask Value",
          type: "text",
          value: 0.0,
          filter: "numbersAndDot"
        }
      ]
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
        { key: "filters", label: "Filters", type: "text", value: 32, filter: "onlyNumbers" },
        { key: "kernel_size", label: "Kernel Size", type: "text", value: 3, filter: "onlyNumbers" },
        { key: "strides", label: "Strides", type: "text", value: 1, filter: "onlyNumbers" },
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
          type: "text",
          value: 1,
          filter: "onlyNumbers"
        },
        {
          key: "groups",
          label: "Groups",
          type: "text",
          value: 1,
          filter: "onlyNumbers"
        },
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
        { key: "filters", label: "Filters", type: "text", value: 32, filter: "onlyNumbers" },
        {
          key: "kernel_size",
          label: "Kernel Size",
          type: "text",
          value: "3,3",
          filter: "numbersAndComma"
        },
        {
          key: "strides",
          label: "Strides",
          type: "text",
          value: "1,1",
          filter: "numbersAndComma"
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
          value: [1, 1],
          filter: "numbersAndComma"
        },
        {
          key: "groups",
          label: "Groups",
          type: "text",
          value: 1,
          filter: "onlyNumbers"
        },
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
        { key: "filters", label: "Filters", type: "text", value: 32, filter: "onlyNumbers" },
        {
          key: "kernel_size",
          label: "Kernel Size",
          type: "text",
          value: "3,3,3",
          filter: "numbersAndComma"
        },
        {
          key: "strides",
          label: "Strides",
          type: "text",
          value: "1,1,1",
          filter: "numbersAndComma"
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
          value: [1, 1, 1],
          filter: "numbersAndComma"
        },
        {
          key: "groups",
          label: "Groups",
          type: "text",
          value: 1,
          filter: "onlyNumbers"
        },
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
        { key: "filters", label: "Filters", type: "text", value: 32, filter: "onlyNumbers" },
        { key: "kernel_size", label: "Kernel Size", type: "text", value: 3, filter: "onlyNumbers" },
        {
          key: "strides",
          label: "Strides",
          type: "text",
          value: "1,1",
          filter: "numbersAndComma"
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
          type: "text",
          value: 1,
          filter: "onlyNumbers"
        },
        {
          key: "depth_multiplier",
          label: "Depth Multiplier",
          type: "text",
          value: 1,
          filter: "onlyNumbers"
        },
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
        { key: "filters", label: "Filters", type: "text", value: 32, filter: "onlyNumbers" },
        {
          key: "kernel_size",
          label: "Kernel Size",
          type: "text",
          value: "3,3",
          filter: "numbersAndComma"
        },
        {
          key: "strides",
          label: "Strides",
          type: "text",
          value: "1,1",
          filter: "numbersAndComma"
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
          value: [1, 1],
          filter: "numbersAndComma"
        },
        {
          key: "depth_multiplier",
          label: "Depth Multiplier",
          type: "text",
          value: 1,
          filter: "onlyNumbers"
        },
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
        {
          key: "kernel_size",
          label: "Kernel Size",
          type: "text",
          value: "3",
          filter: "onlyNumbers"
        },
        { key: "strides", label: "Strides", type: "text", value: "1,1", filter: "numbersAndComma" },
        {
          key: "padding",
          label: "Padding",
          type: "select",
          value: "valid",
          choices: paddingChoices
        },
        {
          key: "depth_multiplier",
          label: "Depth Multiplier",
          type: "text",
          value: 1,
          filter: "onlyNumbers"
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
          type: "text",
          value: 1,
          filter: "onlyNumbers"
        },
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
        {
          key: "kernel_size",
          label: "Kernel Size",
          type: "text",
          value: "3,3",
          filter: "numbersAndComma"
        },
        { key: "strides", label: "Strides", type: "text", value: "1,1", filter: "numbersAndComma" },
        {
          key: "padding",
          label: "Padding",
          type: "select",
          value: "valid",
          choices: paddingChoices
        },
        {
          key: "depth_multiplier",
          label: "Depth Multiplier",
          type: "text",
          value: 1,
          filter: "onlyNumbers"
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
          value: [1, 1],
          filter: "numbersAndComma"
        },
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
        { key: "filters", label: "Filters", type: "text", value: 32, filter: "onlyNumbers" },
        { key: "kernel_size", label: "Kernel Size", type: "text", value: 3, filter: "onlyNumbers" },
        {
          key: "strides",
          label: "Strides",
          type: "text",
          value: "1",
          filter: "onlyNumbers"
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
          type: "text",
          value: 1,
          filter: "onlyNumbers"
        },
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
        { key: "filters", label: "Filters", type: "text", value: 32, filter: "onlyNumbers" },
        {
          key: "kernel_size",
          label: "Kernel Size",
          type: "text",
          value: "3,3",
          filter: "numbersAndComma"
        },
        {
          key: "strides",
          label: "Strides",
          type: "text",
          value: "1,1",
          filter: "numbersAndComma"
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
          value: [1, 1],
          filter: "numbersAndComma"
        },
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
        { key: "filters", label: "Filters", type: "text", value: 32, filter: "onlyNumbers" },
        {
          key: "kernel_size",
          label: "Kernel Size",
          type: "text",
          value: "3,3,3",
          filter: "numbersAndComma"
        },
        {
          key: "strides",
          label: "Strides",
          type: "text",
          value: "1,1,1",
          filter: "numbersAndComma"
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
          value: [1, 1, 1],
          filter: "numbersAndComma"
        },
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
        { key: "pool_size", label: "Pool Size", type: "text", value: 2, filter: "onlyNumbers" },
        { key: "strides", label: "Strides", type: "text", value: "2", filter: "noneNumbersComma" },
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
        {
          key: "pool_size",
          label: "Pool Size",
          type: "text",
          value: "2,2",
          filter: "numbersAndComma"
        },
        { key: "strides", label: "Strides", type: "text", value: "2,2", filter: "numbersAndComma" },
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
        {
          key: "pool_size",
          label: "Pool Size",
          type: "text",
          value: "2,2,2",
          filter: "numbersAndComma"
        },
        { key: "strides", label: "Strides", type: "text", value: "2", filter: "numbersAndComma" },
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
        { key: "pool_size", label: "Pool Size", type: "text", value: "2", filter: "onlyNumbers" },
        { key: "strides", label: "Strides", type: "text", value: "2", filter: "noneNumbersComma" },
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
        {
          key: "pool_size",
          label: "Pool Size",
          type: "text",
          value: "2,2",
          filter: "numbersAndComma"
        },
        {
          key: "strides",
          label: "Strides",
          type: "text",
          value: "2,2",
          filter: "noneNumbersComma"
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
        {
          key: "pool_size",
          label: "Pool Size",
          type: "text",
          value: "2,2,2",
          filter: "numbersAndComma"
        },
        {
          key: "strides",
          label: "Strides",
          type: "text",
          value: "2,2,2",
          filter: "noneNumbersComma"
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
        {
          key: "rate",
          label: "Rate",
          type: "text",
          value: 0.5,
          filter: "numbersAndDot",
          min: 0.0,
          max: 1.0
        },
        { key: "seed", label: "Seed", type: "text", value: 0, filter: "onlyNumbers" }
      ]
    },
    details: {
      description: "학습 중에 일부 뉴런을 무작위로 비활성화하여 과적합을 방지합니다.",
      usage: "주로 Dense 레이어나 Convolutional 레이어 다음에 위치합니다.",
      parameters: [
        { name: "rate", explanation: "비활성화할 뉴런의 비율 (0과 1 사이)." },
        { name: "seed", explanation: "재현성을 위한 난수 시드값." }
      ]
    }
  },
  {
    title: "BatchNormalization",
    type: "batch_normalization",
    apiDataTemplate: {
      type: "batch_normalization",
      options: [
        { key: "axis", label: "Axis", type: "text", value: 1, filter: "onlyNumbers" },
        { key: "momentum", label: "Momentum", type: "text", value: 0.99, filter: "numbersAndDot" },
        { key: "epsilon", label: "Epsilon", type: "text", value: 0.001, filter: "numbersAndDot" },
        { key: "center", label: "Center", type: "select", value: true, choices: [true, false] },
        { key: "scale", label: "Scale", type: "select", value: true, choices: [true, false] },
        {
          key: "beta_initializer",
          label: "Beta Initializer",
          type: "text",
          value: "zeros",
          filter: "onlyEnglish"
        },
        {
          key: "gamma_initializer",
          label: "Gamma Initializer",
          type: "text",
          value: "ones",
          filter: "onlyEnglish"
        }
      ]
    },
    details: {
      description: "배치 단위로 입력을 정규화하여 학습을 안정화하고 가속화합니다.",
      usage: "주로 Dense 레이어나 Convolutional 레이어 다음에 위치하여 학습을 안정화합니다.",
      parameters: [
        { name: "axis", explanation: "정규화되어야 할 축을 정합니다. 정수입니다." },
        { name: "momentum", explanation: "이동 평균의 모멘텀입니다. 실수입니다." },
        {
          name: "epsilon",
          explanation:
            "0으로 나누는 것을 피하기 위해 분산에 작은 부동 소수점을 추가합니다. 실수입니다."
        },
        {
          name: "center",
          explanation: "true이면 정규화된 텐서에 베타의 오프셋을 추가합니다. true 또는 false입니다."
        },
        { name: "scale", explanation: "true이면 감마를 곱합니다. true 또는 false입니다." },
        { name: "beta_initializer", explanation: "베타 가중치를 초기화합니다." },
        { name: "gamma_initializer", explanation: "감마 가중치에 대한 초기화합니다." }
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
      options: [
        {
          key: "target_shape",
          label: "Target Shape",
          type: "text",
          value: "28,28,1",
          filter: "numbersAndComma"
        }
      ]
    },
    details: {
      description: "입력 텐서의 형태를 지정된 형태로 바꿉니다.",
      usage: "데이터의 차원 구조를 특정 레이어의 입력 요구사항에 맞게 변경할 때 사용됩니다.",
      parameters: [{ name: "target_shape", explanation: "변경할 목표 형태. (예: 28,28,1)" }]
    }
  },
  {
    title: "Permute",
    type: "permute",
    apiDataTemplate: {
      type: "permute",
      options: [
        { key: "dims", label: "Dims", type: "text", value: "2,1", filter: "numbersAndComma" }
      ]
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
      options: [{ key: "n", label: "n", type: "text", value: 2, filter: "onlyNumbers" }]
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
      options: [
        {
          key: "cropping",
          label: "Cropping",
          type: "text",
          value: "1,1",
          filter: "numbersAndComma"
        }
      ]
    },
    details: {
      description: "1D 입력(시퀀스)의 가장자리를 잘라냅니다.",
      usage: "특징 맵의 크기를 조절할 때 사용됩니다.",
      parameters: [{ name: "cropping", explanation: "잘라낼 크기. ((top, bottom), (left, right))" }]
    }
  },
  {
    title: "Cropping2D",
    type: "cropping_2d",
    apiDataTemplate: {
      type: "cropping_2d",
      options: [
        {
          key: "cropping",
          label: "Cropping",
          type: "text",
          value: "1,1",
          filter: "numbersAndComma"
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
        {
          key: "cropping",
          label: "Cropping",
          type: "text",
          value: "1,1,1",
          filter: "numbersAndComma"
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
      options: [{ key: "size", label: "Size", type: "text", value: 2, filter: "onlyNumbers" }]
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
        { key: "size", label: "Size", type: "text", value: "2,2", filter: "numbersAndComma" },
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
        { key: "size", label: "Size", type: "text", value: "2,2,2", filter: "numbersAndComma" },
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
        { key: "padding", label: "Padding", type: "text", value: 1, filter: "onlyNumbers" },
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
        {
          key: "padding",
          label: "Padding",
          type: "text",
          value: "1,1",
          filter: "numbersAndComma"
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
        {
          key: "padding",
          label: "Padding",
          type: "number[3]",
          value: [1, 1, 1]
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
  },
  {
    title: "SimpleRNN",
    type: "simple_rnn",
    apiDataTemplate: {
      type: "simple_rnn",
      options: [
        { key: "units", label: "Units", type: "number", value: 32, filter: "onlyNumbers" },
        {
          key: "activation",
          label: "Activation",
          type: "select",
          value: "tanh",
          choices: activationFunctionChoices
        },
        {
          key: "use_bias",
          label: "Use Bias",
          type: "select",
          value: true,
          choices: isUseBiasChoices
        },
        {
          key: "kernel_initializer",
          label: "Kernel Initializer",
          type: "text",
          value: "glorot_uniform"
        },
        {
          key: "recurrent_initializer",
          label: "Recurrent Initializer",
          type: "text",
          value: "orthogonal"
        },
        {
          key: "bias_initializer",
          label: "Bias Initializer",
          type: "text",
          value: "zeros"
        },
        {
          key: "kernel_regularizer",
          label: "Kernel Regularizer",
          type: "text",
          value: "none"
        },
        {
          key: "recurrent_regularizer",
          label: "Recurrent Regularizer",
          type: "text",
          value: "none"
        },
        {
          key: "bias_regularizer",
          label: "Bias Regularizer",
          type: "text",
          value: "none"
        },
        {
          key: "activity_regularizer",
          label: "Activity Regularizer",
          type: "text",
          value: "none"
        },
        {
          key: "kernel_constraint",
          label: "Kernel Constraint",
          type: "text",
          value: "none"
        },
        {
          key: "recurrent_constraint",
          label: "Recurrent Constraint",
          type: "text",
          value: "none"
        },
        {
          key: "bias_constraint",
          label: "Bias Constraint",
          type: "text",
          value: "none"
        },
        { key: "dropout", label: "Dropout", type: "number", value: 0, filter: "onlyNumbers" },
        {
          key: "recurrent_dropout",
          label: "Recurrent Dropout",
          type: "number",
          value: 0,
          filter: "onlyNumbers"
        },
        { key: "seed", label: "Seed", type: "number", value: null, filter: "onlyNumbers" },
        {
          key: "return_sequences",
          label: "Return Sequences",
          type: "select",
          value: false,
          choices: [true, false]
        },
        {
          key: "return_state",
          label: "Return State",
          type: "select",
          value: false,
          choices: [true, false]
        },
        {
          key: "go_backwards",
          label: "Go Backwards",
          type: "select",
          value: false,
          choices: [true, false]
        },
        {
          key: "stateful",
          label: "Stateful",
          type: "select",
          value: false,
          choices: [true, false]
        },
        {
          key: "unroll",
          label: "Unroll",
          type: "select",
          value: false,
          choices: [true, false]
        }
      ]
    },
    details: {
      description: "완전히 연결된 순환 신경망 레이어입니다.",
      usage: "시계열 데이터나 순차적 데이터를 처리할 때 사용됩니다.",
      parameters: [
        { name: "units", explanation: "출력 공간의 차원입니다. 양의 정수입니다." },
        { name: "activation", explanation: "사용할 활성화 함수입니다. 기본적으로 tanh입니다." },
        { name: "use_bias", explanation: "레이어가 바이어스 벡터를 사용해야 하는지 여부입니다." },
        { name: "return_sequences", explanation: "시퀀스 전체 출력을 반환할지 여부입니다." },
        {
          name: "return_state",
          explanation: "마지막 은닉 상태를 출력에 추가로 반환할지 여부입니다."
        }
      ]
    }
  },
  {
    title: "LSTM",
    type: "lstm",
    apiDataTemplate: {
      type: "lstm",
      options: [
        { key: "units", label: "Units", type: "number", value: 32, filter: "onlyNumbers" },
        {
          key: "activation",
          label: "Activation",
          type: "select",
          value: "tanh",
          choices: activationFunctionChoices
        },
        {
          key: "recurrent_activation",
          label: "Recurrent Activation",
          type: "select",
          value: "sigmoid",
          choices: activationFunctionChoices
        },
        {
          key: "use_bias",
          label: "Use Bias",
          type: "select",
          value: true,
          choices: isUseBiasChoices
        },
        {
          key: "kernel_initializer",
          label: "Kernel Initializer",
          type: "text",
          value: "glorot_uniform"
        },
        {
          key: "recurrent_initializer",
          label: "Recurrent Initializer",
          type: "text",
          value: "orthogonal"
        },
        {
          key: "bias_initializer",
          label: "Bias Initializer",
          type: "text",
          value: "zeros"
        },
        {
          key: "unit_forget_bias",
          label: "Unit Forget Bias",
          type: "select",
          value: true,
          choices: [true, false]
        },
        {
          key: "kernel_regularizer",
          label: "Kernel Regularizer",
          type: "text",
          value: "none"
        },
        {
          key: "recurrent_regularizer",
          label: "Recurrent Regularizer",
          type: "text",
          value: "none"
        },
        {
          key: "bias_regularizer",
          label: "Bias Regularizer",
          type: "text",
          value: "none"
        },
        {
          key: "activity_regularizer",
          label: "Activity Regularizer",
          type: "text",
          value: "none"
        },
        {
          key: "kernel_constraint",
          label: "Kernel Constraint",
          type: "text",
          value: "none"
        },
        {
          key: "recurrent_constraint",
          label: "Recurrent Constraint",
          type: "text",
          value: "none"
        },
        {
          key: "bias_constraint",
          label: "Bias Constraint",
          type: "text",
          value: "none"
        },
        { key: "dropout", label: "Dropout", type: "number", value: 0, filter: "onlyNumbers" },
        {
          key: "recurrent_dropout",
          label: "Recurrent Dropout",
          type: "number",
          value: 0,
          filter: "onlyNumbers"
        },
        { key: "seed", label: "Seed", type: "number", value: null, filter: "onlyNumbers" },
        {
          key: "return_sequences",
          label: "Return Sequences",
          type: "select",
          value: false,
          choices: [true, false]
        },
        {
          key: "return_state",
          label: "Return State",
          type: "select",
          value: false,
          choices: [true, false]
        },
        {
          key: "go_backwards",
          label: "Go Backwards",
          type: "select",
          value: false,
          choices: [true, false]
        },
        {
          key: "stateful",
          label: "Stateful",
          type: "select",
          value: false,
          choices: [true, false]
        },
        {
          key: "unroll",
          label: "Unroll",
          type: "select",
          value: false,
          choices: [true, false]
        }
      ]
    },
    details: {
      description: "Long Short-Term Memory 순환 신경망 레이어입니다.",
      usage: "장기 의존성을 가진 시계열 데이터나 순차적 데이터를 처리할 때 사용됩니다.",
      parameters: [
        { name: "units", explanation: "출력 공간의 차원입니다. 양의 정수입니다." },
        { name: "activation", explanation: "사용할 활성화 함수입니다. 기본적으로 tanh입니다." },
        {
          name: "recurrent_activation",
          explanation: "재귀 단계에 사용할 활성화 함수입니다. 기본적으로 sigmoid입니다."
        },
        { name: "use_bias", explanation: "레이어가 바이어스 벡터를 사용해야 하는지 여부입니다." },
        { name: "return_sequences", explanation: "시퀀스 전체 출력을 반환할지 여부입니다." },
        {
          name: "return_state",
          explanation: "마지막 은닉 상태와 캐리 상태를 출력에 추가로 반환할지 여부입니다."
        }
      ]
    }
  }
];

export const availableBlocks = _availableBlocks.map((b) => ({
  ...b,
  category:
    categoryMap[b.title] ||
    (b.type === "dataset" || b.type === "custom_dataset" ? "dataset" : "layer")
}));
