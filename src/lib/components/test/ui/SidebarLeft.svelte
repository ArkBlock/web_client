<script>
  // @ts-nocheck
  import BlockDetailModal from "./BlockDetailModal.svelte";
  import { CornerDownLeft, CircuitBoard, Cpu, Layers } from "lucide-svelte";

  let showDetailModal = false;
  let selectedBlockForDetail = null;
  let searchTerm = "";

  let isPanelOpen = false;
  let selectedMainCategory = null;

  // [핵심 수정 1] 검색어가 입력되면, 카테고리 선택을 해제하고 패널을 엽니다.
  // 이렇게 하면 검색 시 항상 전체 블록 리스트를 대상으로 검색할 수 있습니다.
  $: if (searchTerm.trim() !== "") {
    isPanelOpen = true;
    selectedMainCategory = null; // 카테고리 선택 해제
  }

  const mainCategories = [
    { name: "입력/전처리", icon: CornerDownLeft, label: "입력", color: "#2c3e50" },
    { name: "밀집연결/일반연산", icon: CircuitBoard, label: "연산", color: "#16a085" },
    { name: "합성곱", icon: Cpu, label: "합성곱", color: "#2980b9" },
    { name: "풀링", icon: Layers, label: "풀링", color: "#8e44ad" }
  ];

  // (categoryMap, availableBlocks 등 나머지 데이터는 이전과 동일하게 유지됩니다)
  const categoryMap = {
    InputLayer: "입력/전처리",
    Embedding: "입력/전처리",
    Masking: "입력/전처리",
    Identity: "입력/전처리",
    Dense: "밀집연결/일반연산",
    Activation: "밀집연결/일반연산",
    EinsumDense: "밀집연결/일반연산",
    Flatten: "밀집연결/일반연산",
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
    GlobalAveragePooling3D: "풀링"
  };

  const availableBlocks = [
    // --- 모든 블록 정의는 이전과 동일하게 유지됩니다 ---
    {
      title: "InputLayer",
      description: "모델의 시작점",
      category: "layer",
      type: "input_layer",
      apiDataTemplate: {
        type: "input_layer",
        options: [{ key: "shape", label: "Shape", type: "text", value: "28,28,1" }]
      },
      details: {
        description: "딥러닝 모델에 데이터가 들어오는 '입구'입니다.",
        usage: "모든 모델의 가장 처음에 사용합니다.",
        parameters: [
          { name: "shape", explanation: "입력될 데이터의 모양입니다. (예: 가로,세로,채널)" }
        ]
      }
    },
    {
      title: "Dense",
      description: "신경망 계층",
      category: "layer",
      type: "dense",
      apiDataTemplate: {
        type: "dense",
        options: [
          { key: "units", label: "Units", type: "number", value: 10 },
          {
            key: "activation",
            label: "Activation",
            type: "select",
            value: "softmax",
            choices: ["relu", "sigmoid", "softmax", "tanh", "none"]
          },
          {
            key: "use_bias",
            label: "Use Bias",
            type: "select",
            value: true,
            choices: [true, false]
          }
        ]
      },
      details: {
        description: "가장 기본적인 신경망 레이어입니다.",
        usage: "Flatten 이후 특징들을 조합하여 분류 작업을 수행할 때 주로 사용됩니다.",
        parameters: [
          { name: "units", explanation: "레이어에 있는 뉴런(노드)의 개수입니다." },
          { name: "activation", explanation: "결과에 적용할 활성화 함수입니다." }
        ]
      }
    },
    {
      title: "Activation",
      description: "활성 함수 적용",
      category: "layer",
      type: "activation",
      apiDataTemplate: {
        type: "activation",
        options: [
          {
            key: "activation",
            label: "Activation",
            type: "select",
            value: "relu",
            choices: ["relu", "sigmoid", "softmax", "tanh"]
          }
        ]
      },
      details: {
        description: "독립적인 활성화 함수 레이어입니다.",
        usage: "특정 레이어의 출력에만 별도로 활성화 함수를 적용하고 싶을 때 사용됩니다.",
        parameters: [{ name: "activation", explanation: "적용할 활성화 함수의 종류입니다." }]
      }
    },
    {
      title: "Embedding",
      description: "단어를 벡터로 변환",
      category: "layer",
      type: "embedding",
      apiDataTemplate: {
        type: "embedding",
        options: [
          { key: "input_dim", label: "Input Dim", type: "number", value: 1000 },
          { key: "output_dim", label: "Output Dim", type: "number", value: 64 }
        ]
      },
      details: {
        description: "단어를 나타내는 정수를 의미 있는 저차원 벡터로 변환합니다.",
        usage: "주로 텍스트 데이터를 모델의 입력으로 사용할 때 사용됩니다.",
        parameters: [
          { name: "input_dim", explanation: "사전(vocabulary)에 있는 총 단어의 개수입니다." },
          { name: "output_dim", explanation: "각 단어를 표현할 벡터의 차원(크기)입니다." }
        ]
      }
    },
    {
      title: "Masking",
      description: "특정 값을 건너뜀",
      category: "layer",
      type: "masking",
      apiDataTemplate: {
        type: "masking",
        options: [{ key: "mask_value", label: "Mask Value", type: "number", value: 0.0 }]
      },
      details: {
        description: "시퀀스 데이터에서 특정 값(예: 0)을 무시하도록 모델에 알려줍니다.",
        usage: "Embedding 레이어 다음에 사용하여 패딩 값을 계산에서 제외시킵니다.",
        parameters: [{ name: "mask_value", explanation: "무시할 특정 실수 값입니다." }]
      }
    },
    {
      title: "Identity",
      description: "기능이 없는 식별용",
      category: "layer",
      type: "identity",
      apiDataTemplate: { type: "identity", options: [] },
      details: {
        description: "입력받은 데이터를 아무런 변경 없이 그대로 출력합니다.",
        usage: "모델 구조 디버깅이나 특정 경로를 식별하기 위한 표식 등으로 사용됩니다.",
        parameters: []
      }
    },
    {
      title: "Flatten",
      description: "1차원 데이터로 변경",
      category: "layer",
      type: "flatten",
      apiDataTemplate: { type: "flatten", options: [] },
      details: {
        description: "다차원 데이터를 1차원의 긴 벡터로 쭉 펴주는 역할을 합니다.",
        usage: "Conv, Pooling 레이어에서 Dense 레이어로 넘어갈 때 그 사이에 사용됩니다.",
        parameters: []
      }
    },
    {
      title: "EinsumDense",
      description: "Einsum 방정식 적용",
      category: "layer",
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
            choices: ["relu", "sigmoid", "softmax", "tanh", "none"]
          }
        ]
      },
      details: {
        description: "아인슈타인 표기법을 사용하여 복잡한 텐서 연산을 수행합니다.",
        usage: "표준 레이어로 표현하기 어려운 복잡한 행렬 연산이 필요할 때 사용됩니다.",
        parameters: [
          { name: "equation", explanation: "연산을 정의하는 아인슈타인 표기법 방정식입니다." },
          { name: "output_shape", explanation: "출력 데이터의 모양입니다." }
        ]
      }
    },
    {
      title: "Conv1D",
      description: "1D 데이터 합성곱",
      category: "layer",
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
            choices: ["valid", "same", "causal"]
          },
          {
            key: "activation",
            label: "Activation",
            type: "select",
            value: "relu",
            choices: ["relu", "sigmoid", "softmax", "tanh", "none"]
          },
          {
            key: "use_bias",
            label: "Use Bias",
            type: "select",
            value: true,
            choices: [true, false]
          }
        ]
      },
      details: {
        description: "1차원 시퀀스 데이터(텍스트, 시계열)에서 지역적인 패턴을 추출합니다.",
        usage: "자연어 처리나 시계열 분석에서 주로 사용됩니다.",
        parameters: [
          { name: "filters", explanation: "적용할 필터의 개수입니다." },
          { name: "kernel_size", explanation: "한 번에 볼 시퀀스의 길이(필터의 크기)입니다." }
        ]
      }
    },
    {
      title: "Conv2D",
      description: "2D 데이터 합성곱",
      category: "layer",
      type: "conv_2d",
      apiDataTemplate: {
        type: "conv_2d",
        options: [
          { key: "filters", label: "Filters", type: "number", value: 32 },
          { key: "kernel_size", label: "Kernel Size", type: "text", value: "3,3" },
          { key: "strides", label: "Strides", type: "text", value: "1,1" },
          {
            key: "padding",
            label: "Padding",
            type: "select",
            value: "valid",
            choices: ["valid", "same"]
          },
          {
            key: "activation",
            label: "Activation",
            type: "select",
            value: "relu",
            choices: ["relu", "sigmoid", "softmax", "tanh", "none"]
          },
          {
            key: "use_bias",
            label: "Use Bias",
            type: "select",
            value: true,
            choices: [true, false]
          }
        ]
      },
      details: {
        description: "이미지 같은 2D 데이터에서 특징(feature)을 추출하는 필터 역할을 합니다.",
        usage: "이미지 분류, 객체 탐지 등 컴퓨터 비전 작업의 핵심 레이어입니다.",
        parameters: [
          { name: "filters", explanation: "적용할 필터(커널)의 개수입니다." },
          { name: "kernel_size", explanation: "필터(커널)의 크기(가로, 세로)입니다." }
        ]
      }
    },
    {
      title: "Conv3D",
      description: "3D 데이터 합성곱",
      category: "layer",
      type: "conv_3d",
      apiDataTemplate: {
        type: "conv_3d",
        options: [
          { key: "filters", label: "Filters", type: "number", value: 32 },
          { key: "kernel_size", label: "Kernel Size", type: "text", value: "3,3,3" },
          { key: "strides", label: "Strides", type: "text", value: "1,1,1" },
          {
            key: "padding",
            label: "Padding",
            type: "select",
            value: "valid",
            choices: ["valid", "same"]
          },
          {
            key: "activation",
            label: "Activation",
            type: "select",
            value: "relu",
            choices: ["relu", "sigmoid", "softmax", "tanh", "none"]
          },
          {
            key: "use_bias",
            label: "Use Bias",
            type: "select",
            value: true,
            choices: [true, false]
          }
        ]
      },
      details: {
        description:
          "비디오나 의료 영상(CT, MRI) 같은 3D 데이터에서 공간적/시간적 특징을 추출합니다.",
        usage: "동영상 분류, 3D 의료 영상 분석 등에 사용됩니다.",
        parameters: [
          { name: "filters", explanation: "적용할 필터의 개수입니다." },
          { name: "kernel_size", explanation: "3차원 필터의 크기 (깊이, 가로, 세로)입니다." }
        ]
      }
    },
    {
      title: "SeparableConv1D",
      description: "분리 가능한 1D 합성곱",
      category: "layer",
      type: "separable_conv_1d",
      apiDataTemplate: {
        type: "separable_conv_1d",
        options: [
          { key: "filters", label: "Filters", type: "number", value: 32 },
          { key: "kernel_size", label: "Kernel Size", type: "number", value: 3 },
          { key: "strides", label: "Strides", type: "number", value: 1 },
          {
            key: "padding",
            label: "Padding",
            type: "select",
            value: "valid",
            choices: ["valid", "same"]
          },
          { key: "depth_multiplier", label: "Depth Multiplier", type: "number", value: 1 },
          {
            key: "activation",
            label: "Activation",
            type: "select",
            value: "relu",
            choices: ["relu", "sigmoid", "softmax", "tanh", "none"]
          },
          {
            key: "use_bias",
            label: "Use Bias",
            type: "select",
            value: true,
            choices: [true, false]
          }
        ]
      },
      details: {
        description: "Conv1D보다 계산 효율성이 높은 버전의 합성곱입니다.",
        usage: "모바일 등 경량화된 모델에서 Conv1D를 대체하여 사용될 수 있습니다.",
        parameters: [
          { name: "filters", explanation: "적용할 필터의 개수입니다." },
          { name: "depth_multiplier", explanation: "각 입력 채널에 적용되는 출력 채널의 수입니다." }
        ]
      }
    },
    {
      title: "SeparableConv2D",
      description: "분리 가능한 2D 합성곱",
      category: "layer",
      type: "separable_conv_2d",
      apiDataTemplate: {
        type: "separable_conv_2d",
        options: [
          { key: "filters", label: "Filters", type: "number", value: 32 },
          { key: "kernel_size", label: "Kernel Size", type: "text", value: "3,3" },
          { key: "strides", label: "Strides", type: "text", value: "1,1" },
          {
            key: "padding",
            label: "Padding",
            type: "select",
            value: "valid",
            choices: ["valid", "same"]
          },
          { key: "depth_multiplier", label: "Depth Multiplier", type: "number", value: 1 },
          {
            key: "activation",
            label: "Activation",
            type: "select",
            value: "relu",
            choices: ["relu", "sigmoid", "softmax", "tanh", "none"]
          },
          {
            key: "use_bias",
            label: "Use Bias",
            type: "select",
            value: true,
            choices: [true, false]
          }
        ]
      },
      details: {
        description: "Conv2D보다 계산 효율성이 높은 버전의 합성곱입니다.",
        usage: "모바일 등 경량화된 모델에서 Conv2D를 대체하여 사용될 수 있습니다.",
        parameters: [
          { name: "filters", explanation: "적용할 필터의 개수입니다." },
          { name: "depth_multiplier", explanation: "각 입력 채널에 적용되는 출력 채널의 수입니다." }
        ]
      }
    },
    {
      title: "DepthwiseConv1D",
      description: "깊이별 1D 합성곱",
      category: "layer",
      type: "depthwise_conv_1d",
      apiDataTemplate: {
        type: "depthwise_conv_1d",
        options: [
          { key: "kernel_size", label: "Kernel Size", type: "number", value: 3 },
          { key: "strides", label: "Strides", type: "number", value: 1 },
          {
            key: "padding",
            label: "Padding",
            type: "select",
            value: "valid",
            choices: ["valid", "same"]
          },
          { key: "depth_multiplier", label: "Depth Multiplier", type: "number", value: 1 },
          {
            key: "activation",
            label: "Activation",
            type: "select",
            value: "relu",
            choices: ["relu", "sigmoid", "softmax", "tanh", "none"]
          },
          {
            key: "use_bias",
            label: "Use Bias",
            type: "select",
            value: true,
            choices: [true, false]
          }
        ]
      },
      details: {
        description: "SeparableConv의 첫 단계로, 각 입력 채널별로 독립적인 합성곱을 수행합니다.",
        usage:
          "SeparableConv의 구성 요소로, 직접 사용하기보다는 모델 구조상 필요한 경우에 사용됩니다.",
        parameters: [
          { name: "kernel_size", explanation: "필터의 크기입니다." },
          { name: "depth_multiplier", explanation: "각 입력 채널에 적용되는 출력 채널의 수입니다." }
        ]
      }
    },
    {
      title: "DepthwiseConv2D",
      description: "깊이별 2D 합성곱",
      category: "layer",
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
            choices: ["valid", "same"]
          },
          { key: "depth_multiplier", label: "Depth Multiplier", type: "number", value: 1 },
          {
            key: "activation",
            label: "Activation",
            type: "select",
            value: "relu",
            choices: ["relu", "sigmoid", "softmax", "tanh", "none"]
          },
          {
            key: "use_bias",
            label: "Use Bias",
            type: "select",
            value: true,
            choices: [true, false]
          }
        ]
      },
      details: {
        description: "SeparableConv의 첫 단계로, 각 입력 채널별로 독립적인 2D 합성곱을 수행합니다.",
        usage:
          "SeparableConv의 구성 요소로, 직접 사용하기보다는 모델 구조상 필요한 경우에 사용됩니다.",
        parameters: [
          { name: "kernel_size", explanation: "필터의 크기입니다." },
          { name: "depth_multiplier", explanation: "각 입력 채널에 적용되는 출력 채널의 수입니다." }
        ]
      }
    },
    {
      title: "Conv1DTranspose",
      description: "전치 1D 합성곱",
      category: "layer",
      type: "conv_1d_transpose",
      apiDataTemplate: {
        type: "conv_1d_transpose",
        options: [
          { key: "filters", label: "Filters", type: "number", value: 32 },
          { key: "kernel_size", label: "Kernel Size", type: "number", value: 3 },
          { key: "strides", label: "Strides", type: "number", value: 1 },
          {
            key: "padding",
            label: "Padding",
            type: "select",
            value: "valid",
            choices: ["valid", "same"]
          },
          {
            key: "activation",
            label: "Activation",
            type: "select",
            value: "relu",
            choices: ["relu", "sigmoid", "softmax", "tanh", "none"]
          }
        ]
      },
      details: {
        description: "Conv1D의 역연산과 유사하며, 업샘플링에 사용됩니다.",
        usage: "주로 생성 모델(GAN)에서 1D 데이터의 길이를 늘릴 때 사용됩니다.",
        parameters: [
          { name: "filters", explanation: "출력 공간의 차원입니다." },
          { name: "kernel_size", explanation: "필터의 크기입니다." }
        ]
      }
    },
    {
      title: "Conv2DTranspose",
      description: "전치 2D 합성곱",
      category: "layer",
      type: "conv_2d_transpose",
      apiDataTemplate: {
        type: "conv_2d_transpose",
        options: [
          { key: "filters", label: "Filters", type: "number", value: 32 },
          { key: "kernel_size", label: "Kernel Size", type: "text", value: "3,3" },
          { key: "strides", label: "Strides", type: "text", value: "1,1" },
          {
            key: "padding",
            label: "Padding",
            type: "select",
            value: "valid",
            choices: ["valid", "same"]
          },
          {
            key: "activation",
            label: "Activation",
            type: "select",
            value: "relu",
            choices: ["relu", "sigmoid", "softmax", "tanh", "none"]
          }
        ]
      },
      details: {
        description: "Conv2D의 역연산과 유사하며, 업샘플링에 사용됩니다.",
        usage: "주로 생성 모델(GAN)이나 분할 모델에서 이미지의 해상도를 높일 때 사용됩니다.",
        parameters: [
          { name: "filters", explanation: "출력 공간의 차원입니다." },
          { name: "kernel_size", explanation: "필터의 크기(가로, 세로)입니다." }
        ]
      }
    },
    {
      title: "Conv3DTranspose",
      description: "전치 3D 합성곱",
      category: "layer",
      type: "conv_3d_transpose",
      apiDataTemplate: {
        type: "conv_3d_transpose",
        options: [
          { key: "filters", label: "Filters", type: "number", value: 32 },
          { key: "kernel_size", label: "Kernel Size", type: "text", value: "3,3,3" },
          { key: "strides", label: "Strides", type: "text", value: "1,1,1" },
          {
            key: "padding",
            label: "Padding",
            type: "select",
            value: "valid",
            choices: ["valid", "same"]
          },
          {
            key: "activation",
            label: "Activation",
            type: "select",
            value: "relu",
            choices: ["relu", "sigmoid", "softmax", "tanh", "none"]
          }
        ]
      },
      details: {
        description: "Conv3D의 역연산과 유사하며, 업샘플링에 사용됩니다.",
        usage: "주로 생성 모델(GAN)에서 3D 데이터의 해상도를 높일 때 사용됩니다.",
        parameters: [
          { name: "filters", explanation: "출력 공간의 차원입니다." },
          { name: "kernel_size", explanation: "필터의 크기(깊이, 가로, 세로)입니다." }
        ]
      }
    },
    {
      title: "MaxPooling1D",
      description: "1D 데이터 최댓값 풀링",
      category: "layer",
      type: "max_pooling_1d",
      apiDataTemplate: {
        type: "max_pooling_1d",
        options: [
          { key: "pool_size", label: "Pool Size", type: "number", value: 2 },
          { key: "strides", label: "Strides", type: "text", value: "none" },
          {
            key: "padding",
            label: "Padding",
            type: "select",
            value: "valid",
            choices: ["valid", "same"]
          }
        ]
      },
      details: {
        description: "1D 데이터의 크기를 줄여 계산량을 감소시키고, 중요한 특징만 남깁니다.",
        usage: "Conv1D 레이어 다음에 사용하여 특징맵의 크기를 줄일 때 사용합니다.",
        parameters: [
          { name: "pool_size", explanation: "최댓값을 추출할 영역(필터)의 크기입니다." },
          {
            name: "strides",
            explanation:
              "필터를 이동시킬 거리입니다. 'none' 입력 시 pool_size와 동일하게 설정됩니다."
          }
        ]
      }
    },
    {
      title: "MaxPooling2D",
      description: "2D 데이터 최댓값 풀링",
      category: "layer",
      type: "max_pooling_2d",
      apiDataTemplate: {
        type: "max_pooling_2d",
        options: [
          { key: "pool_size", label: "Pool Size", type: "text", value: "2,2" },
          { key: "strides", label: "Strides", type: "text", value: "none" },
          {
            key: "padding",
            label: "Padding",
            type: "select",
            value: "valid",
            choices: ["valid", "same"]
          }
        ]
      },
      details: {
        description: "이미지의 크기를 줄여 계산량을 감소시키고, 중요한 특징만 남깁니다.",
        usage: "Conv2D 레이어 다음에 사용하여 특징맵의 크기를 줄일 때 사용합니다.",
        parameters: [
          {
            name: "pool_size",
            explanation: "최댓값을 추출할 영역(필터)의 크기(가로, 세로)입니다."
          },
          {
            name: "strides",
            explanation:
              "필터를 이동시킬 거리입니다. 'none' 입력 시 pool_size와 동일하게 설정됩니다."
          }
        ]
      }
    },
    {
      title: "MaxPooling3D",
      description: "3D 데이터 최댓값 풀링",
      category: "layer",
      type: "max_pooling_3d",
      apiDataTemplate: {
        type: "max_pooling_3d",
        options: [
          { key: "pool_size", label: "Pool Size", type: "text", value: "2,2,2" },
          { key: "strides", label: "Strides", type: "text", value: "none" },
          {
            key: "padding",
            label: "Padding",
            type: "select",
            value: "valid",
            choices: ["valid", "same"]
          }
        ]
      },
      details: {
        description: "3D 데이터의 크기를 줄여 계산량을 감소시키고, 중요한 특징만 남깁니다.",
        usage: "Conv3D 레이어 다음에 사용하여 특징맵의 크기를 줄일 때 사용합니다.",
        parameters: [
          {
            name: "pool_size",
            explanation: "최댓값을 추출할 영역(필터)의 크기(깊이, 가로, 세로)입니다."
          },
          {
            name: "strides",
            explanation:
              "필터를 이동시킬 거리입니다. 'none' 입력 시 pool_size와 동일하게 설정됩니다."
          }
        ]
      }
    },
    {
      title: "AveragePooling1D",
      description: "1D 데이터 평균 풀링",
      category: "layer",
      type: "average_pooling_1d",
      apiDataTemplate: {
        type: "average_pooling_1d",
        options: [
          { key: "pool_size", label: "Pool Size", type: "number", value: 2 },
          { key: "strides", label: "Strides", type: "text", value: "none" },
          {
            key: "padding",
            label: "Padding",
            type: "select",
            value: "valid",
            choices: ["valid", "same"]
          }
        ]
      },
      details: {
        description: "1D 데이터의 크기를 줄이고, 특징을 부드럽게 만듭니다.",
        usage: "Conv1D 레이어 다음에 사용하며, MaxPooling보다 덜 공격적으로 특징을 요약합니다.",
        parameters: [
          { name: "pool_size", explanation: "평균을 계산할 영역(필터)의 크기입니다." },
          {
            name: "strides",
            explanation:
              "필터를 이동시킬 거리입니다. 'none' 입력 시 pool_size와 동일하게 설정됩니다."
          }
        ]
      }
    },
    {
      title: "AveragePooling2D",
      description: "2D 데이터 평균 풀링",
      category: "layer",
      type: "average_pooling_2d",
      apiDataTemplate: {
        type: "average_pooling_2d",
        options: [
          { key: "pool_size", label: "Pool Size", type: "text", value: "2,2" },
          { key: "strides", label: "Strides", type: "text", value: "none" },
          {
            key: "padding",
            label: "Padding",
            type: "select",
            value: "valid",
            choices: ["valid", "same"]
          }
        ]
      },
      details: {
        description: "이미지의 크기를 줄이고, 특징을 부드럽게 만듭니다.",
        usage: "Conv2D 레이어 다음에 사용하며, MaxPooling보다 덜 공격적으로 특징을 요약합니다.",
        parameters: [
          { name: "pool_size", explanation: "평균을 계산할 영역(필터)의 크기(가로, 세로)입니다." },
          {
            name: "strides",
            explanation:
              "필터를 이동시킬 거리입니다. 'none' 입력 시 pool_size와 동일하게 설정됩니다."
          }
        ]
      }
    },
    {
      title: "AveragePooling3D",
      description: "3D 데이터 평균 풀링",
      category: "layer",
      type: "average_pooling_3d",
      apiDataTemplate: {
        type: "average_pooling_3d",
        options: [
          { key: "pool_size", label: "Pool Size", type: "text", value: "2,2,2" },
          { key: "strides", label: "Strides", type: "text", value: "none" },
          {
            key: "padding",
            label: "Padding",
            type: "select",
            value: "valid",
            choices: ["valid", "same"]
          }
        ]
      },
      details: {
        description: "3D 데이터의 크기를 줄이고, 특징을 부드럽게 만듭니다.",
        usage: "Conv3D 레이어 다음에 사용하며, MaxPooling보다 덜 공격적으로 특징을 요약합니다.",
        parameters: [
          {
            name: "pool_size",
            explanation: "평균을 계산할 영역(필터)의 크기(깊이, 가로, 세로)입니다."
          },
          {
            name: "strides",
            explanation:
              "필터를 이동시킬 거리입니다. 'none' 입력 시 pool_size와 동일하게 설정됩니다."
          }
        ]
      }
    },
    {
      title: "GlobalMaxPooling1D",
      description: "전역 1D 최댓값 풀링",
      category: "layer",
      type: "global_max_pooling_1d",
      apiDataTemplate: {
        type: "global_max_pooling_1d",
        options: [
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
        usage: "Flatten 대신 사용되어 파라미터 수를 줄이고 과적합을 방지하는 데 도움이 됩니다.",
        parameters: [
          { name: "keepdims", explanation: "True일 경우, 공간 차원을 크기 1로 유지합니다." }
        ]
      }
    },
    {
      title: "GlobalMaxPooling2D",
      description: "전역 2D 최댓값 풀링",
      category: "layer",
      type: "global_max_pooling_2d",
      apiDataTemplate: {
        type: "global_max_pooling_2d",
        options: [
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
        usage: "Flatten 대신 사용되어 파라미터 수를 줄이고 과적합을 방지하는 데 도움이 됩니다.",
        parameters: [
          { name: "keepdims", explanation: "True일 경우, 공간 차원을 크기 1로 유지합니다." }
        ]
      }
    },
    {
      title: "GlobalMaxPooling3D",
      description: "전역 3D 최댓값 풀링",
      category: "layer",
      type: "global_max_pooling_3d",
      apiDataTemplate: {
        type: "global_max_pooling_3d",
        options: [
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
        usage: "Flatten 대신 사용되어 파라미터 수를 줄이고 과적합을 방지하는 데 도움이 됩니다.",
        parameters: [
          { name: "keepdims", explanation: "True일 경우, 공간 차원을 크기 1로 유지합니다." }
        ]
      }
    },
    {
      title: "GlobalAveragePooling1D",
      description: "전역 1D 평균 풀링",
      category: "layer",
      type: "global_average_pooling_1d",
      apiDataTemplate: {
        type: "global_average_pooling_1d",
        options: [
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
        usage: "Flatten 대신 사용되어 파라미터 수를 줄이고 과적합을 방지하는 데 도움이 됩니다.",
        parameters: [
          { name: "keepdims", explanation: "True일 경우, 공간 차원을 크기 1로 유지합니다." }
        ]
      }
    },
    {
      title: "GlobalAveragePooling2D",
      description: "전역 2D 평균 풀링",
      category: "layer",
      type: "global_average_pooling_2d",
      apiDataTemplate: {
        type: "global_average_pooling_2d",
        options: [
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
        usage: "Flatten 대신 사용되어 파라미터 수를 줄이고 과적합을 방지하는 데 도움이 됩니다.",
        parameters: [
          { name: "keepdims", explanation: "True일 경우, 공간 차원을 크기 1로 유지합니다." }
        ]
      }
    },
    {
      title: "GlobalAveragePooling3D",
      description: "전역 3D 평균 풀링",
      category: "layer",
      type: "global_average_pooling_3d",
      apiDataTemplate: {
        type: "global_average_pooling_3d",
        options: [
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
        usage: "Flatten 대신 사용되어 파라미터 수를 줄이고 과적합을 방지하는 데 도움이 됩니다.",
        parameters: [
          { name: "keepdims", explanation: "True일 경우, 공간 차원을 크기 1로 유지합니다." }
        ]
      }
    }
  ];

  function handleCategoryClick(categoryName) {
    if (isPanelOpen && selectedMainCategory === categoryName) {
      isPanelOpen = false;
      selectedMainCategory = null;
    } else {
      selectedMainCategory = categoryName;
      isPanelOpen = true;
      searchTerm = ""; // 카테고리 선택 시 검색어 초기화
    }
  }

  // [핵심 수정 2] 블록 필터링 로직 변경
  $: filteredBlocks = availableBlocks.filter((block) => {
    const isSearching = searchTerm.trim() !== "";

    if (isSearching) {
      // 검색 중일 경우: 카테고리와 상관없이 전체 블록에서 검색어와 일치하는 블록을 찾음
      return block.title.toLowerCase().includes(searchTerm.trim().toLowerCase());
    } else {
      // 검색 중이 아닐 경우: 기존과 동일하게 선택된 카테고리의 블록만 표시
      if (!isPanelOpen) return false;
      const myCategory = categoryMap[block.title];
      return myCategory === selectedMainCategory;
    }
  });

  function handleDragStart(e, blockInfo) {
    const dragData = {
      title: blockInfo.title,
      category: blockInfo.category,
      apiDataTemplate: JSON.parse(JSON.stringify(blockInfo.apiDataTemplate))
    };
    e.dataTransfer.setData("application/json", JSON.stringify(dragData));
    e.dataTransfer.effectAllowed = "copy";
  }

  function openDetailModal(blockInfo) {
    selectedBlockForDetail = blockInfo;
    showDetailModal = true;
  }
</script>

<div class="sidebar" class:open={isPanelOpen}>
  <div class="category-nav">
    {#each mainCategories as category (category.name)}
      <button
        class="nav-button"
        class:active={selectedMainCategory === category.name}
        on:click={() => handleCategoryClick(category.name)}
        title={category.name}
      >
        <svelte:component this={category.icon} size={24} />
        <span class="nav-label">{category.label}</span>
      </button>
    {/each}
  </div>

  {#if isPanelOpen}
    <div class="main-content">
      <div class="main-header">
        <!-- [핵심 수정 3] 검색 시 "검색 결과" 제목 표시 -->
        <h3 class="category-title">
          {#if searchTerm.trim() !== ""}
            검색 결과
          {:else}
            {selectedMainCategory}
          {/if}
        </h3>
      </div>
      <div class="search-container">
        <input
          type="text"
          placeholder="전체 블록 검색"
          bind:value={searchTerm}
          class="search-input"
        />
      </div>

      <div class="block-list-container">
        {#each filteredBlocks as blockInfo (blockInfo.title)}
          <div
            role="presentation"
            class="block-item"
            draggable="true"
            on:dragstart={(e) => handleDragStart(e, blockInfo)}
            title={blockInfo.description}
            style="--block-color: {mainCategories.find(
              (c) => c.name === categoryMap[blockInfo.title]
            )?.color || '#7f8c8d'}"
          >
            <div class="block-item-title-wrapper">
              <div class="block-title">{blockInfo.title}</div>
            </div>
            <button
              class="help-button"
              on:click|preventDefault|stopPropagation={() => openDetailModal(blockInfo)}
            >
              ?
            </button>
          </div>
        {/each}
      </div>
    </div>
  {/if}
</div>

{#if showDetailModal}
  <BlockDetailModal blockInfo={selectedBlockForDetail} on:close={() => (showDetailModal = false)} />
{/if}

<style>
  .sidebar {
    width: 80px; /* 닫혔을 때 너비 */
    height: 100%;
    background-color: #ffffff;
    border-right: 1px solid #e9ecef;
    display: flex;
    transition: width 0.3s ease-in-out;
    position: relative;
  }
  .sidebar.open {
    width: 400px; /* 열렸을 때 너비 */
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
    width: 70px;
    height: 70px;
    border-radius: 12px;
    border: none;
    background-color: transparent;
    color: #868e96;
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
    font-size: 11px;
    font-weight: 500;
    margin-top: 2px;
  }

  .main-content {
    flex-grow: 1;
    display: flex;
    flex-direction: column;
    padding: 16px;
    gap: 16px;
    overflow: hidden;
    width: calc(400px - 80px);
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

  .block-list-container {
    flex-grow: 1;
    overflow-y: auto;
    padding-right: 8px;
  }
  .block-list-container::-webkit-scrollbar {
    width: 6px;
  }
  .block-list-container::-webkit-scrollbar-track {
    background: transparent;
  }
  .block-list-container::-webkit-scrollbar-thumb {
    background-color: #dce1e6;
    border-radius: 10px;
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
    margin-left: auto;
  }
  .help-button:hover {
    background-color: #e9ecef;
    border-color: #adb5bd;
    color: #495057;
  }
</style>
