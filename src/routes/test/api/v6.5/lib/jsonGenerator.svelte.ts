// src/lib/jsonGenerator.ts - JSON 생성 유틸리티

import type { Block, ProjectJSON, TrainingConfig, LayerOptions } from "./types.svelte.js";

export function generateBlockJSON(blocks: Block[], config: TrainingConfig): ProjectJSON {
  if (blocks.length === 0) {
    throw new Error("생성할 블록이 없습니다");
  }

  const inputBlocks = blocks.filter((b) => b.type === "input");
  const layerBlocks = blocks.filter((b) => b.type !== "input");

  if (inputBlocks.length === 0) {
    throw new Error("입력 블록이 필요합니다");
  }

  if (layerBlocks.length === 0) {
    throw new Error("최소 하나의 레이어 블록이 필요합니다");
  }

  // JSON 구조 생성
  const codeJson: ProjectJSON = {
    version: 1,
    inputs: inputBlocks.map((block) => ({
      id: parseInt(String(block.options.dataset_id)) || 1
    })),
    layers: layerBlocks.map((block) => {
      const layer = {
        id: block.id,
        type: block.type,
        options: {} as LayerOptions & Record<string, unknown>
      };

      // 각 레이어 타입별 옵션 처리
      Object.keys(block.options).forEach((key) => {
        let value = block.options[key];

        // 리스트 형태 옵션 처리 (kernel_size, pool_size 등)
        if (["kernel_size", "pool_size", "strides"].includes(key)) {
          if (typeof value === "string" && value.includes(",")) {
            value = value.split(",").map((s: string) => parseInt(s.trim()));
          }
        }

        // 숫자 타입 처리
        if (["filters", "units"].includes(key)) {
          value = parseInt(String(value)) || null;
        }

        // activation이 'none'이면 null로 처리
        if (key === "activation" && value === "none") {
          value = null;
        }

        (layer.options as Record<string, unknown>)[key] = value;
      });

      return layer;
    }),
    compile: {
      optimizer: "adam",
      loss: "sparse_categorical_crossentropy",
      metrics: ["accuracy"]
    },
    fit: {
      epochs: config.epochs,
      batch_size: config.batchSize
    }
  };

  return codeJson;
}

export function getJSONPreview(blocks: Block[], config: TrainingConfig): string {
  try {
    const blockData = generateBlockJSON(blocks, config);
    return JSON.stringify(blockData, null, 2);
  } catch (error) {
    return `오류: ${(error as Error).message}`;
  }
}
