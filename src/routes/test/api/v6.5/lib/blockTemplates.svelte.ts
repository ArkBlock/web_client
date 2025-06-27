// src/lib/blockTemplates.ts - 블록 템플릿 정의

import type { BlockTemplate } from "./types.svelte.js";

export const blockTemplates: Record<string, BlockTemplate> = {
  input: {
    title: "📥 입력",
    options: {
      dataset_id: { type: "number", default: 1, label: "데이터셋 ID" }
    }
  },
  conv_2d: {
    title: "🔍 Conv2D",
    options: {
      filters: { type: "number", default: 32, label: "필터 수" },
      kernel_size: { type: "text", default: "3,3", label: "커널 크기" },
      activation: {
        type: "select",
        default: "relu",
        options: ["relu", "sigmoid", "tanh", "none"],
        label: "활성화 함수"
      }
    }
  },
  max_pooling_2d: {
    title: "📉 MaxPool2D",
    options: {
      pool_size: { type: "text", default: "2,2", label: "풀 크기" }
    }
  },
  flatten: {
    title: "📏 Flatten",
    options: {}
  },
  dense: {
    title: "🔗 Dense",
    options: {
      units: { type: "number", default: 128, label: "뉴런 수" },
      activation: {
        type: "select",
        default: "relu",
        options: ["relu", "sigmoid", "tanh", "softmax"],
        label: "활성화 함수"
      }
    }
  }
};
