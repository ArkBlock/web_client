// 블록 로직
import { BLOCK_TEMPLATES } from "../constants/blockTemplates.js";
import type { Block, AppState } from "../types.js";

export class BlockService {
  static addBlock(state: AppState, type: string): void {
    const template = BLOCK_TEMPLATES[type];
    if (!template) return;

    state.blockCounter++;

    const newBlock: Block = {
      id: state.blockCounter,
      type: type,
      x: 100 + Math.random() * 200,
      y: 100 + Math.random() * 200,
      options: {}
    };

    // 기본값 설정
    Object.keys(template.options).forEach((key) => {
      newBlock.options[key] = template.options[key].default;
    });

    state.blocks = [...state.blocks, newBlock];
    console.log("블록 추가:", newBlock);
  }

  static removeBlock(state: AppState, id: number): void {
    state.blocks = state.blocks.filter((b) => b.id !== id);
    state.connections = state.connections.filter((c) => c.from !== id && c.to !== id);

    if (state.selectedBlock?.id === id) {
      state.selectedBlock = null;
    }
  }

  static selectBlock(state: AppState, block: Block): void {
    state.selectedBlock = block;
  }

  static clearAllBlocks(state: AppState): void {
    state.blocks = [];
    state.connections = [];
    state.selectedBlock = null;
    state.blockCounter = 0;
  }

  static generateBlockJSON(
    blocks: Block[],
    optimizer: string,
    lossFunction: string,
    metrics: string
  ) {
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

    return {
      version: 1,
      inputs: inputBlocks.map((block) => ({
        id: parseInt(block.options.dataset_id) || 1
      })),
      layers: layerBlocks.map((block) => {
        const layer = {
          id: block.id,
          type: block.type,
          // eslint-disable-next-line
          options: {} as Record<string, any>
        };

        Object.keys(block.options).forEach((key) => {
          let value = block.options[key];

          if (["kernel_size", "pool_size", "strides"].includes(key)) {
            if (typeof value === "string" && value.includes(",")) {
              value = value.split(",").map((s: string) => parseInt(s.trim()));
            }
          }

          if (["filters", "units"].includes(key)) {
            value = parseInt(value) || null;
          }

          if (key === "activation" && value === "none") {
            value = null;
          }

          layer.options[key] = value;
        });

        return layer;
      }),
      compile: {
        optimizer: optimizer,
        loss: lossFunction,
        metrics: [metrics]
      }
    };
  }

  static validateBlocks(blocks: Block[]): string | null {
    if (blocks.length === 0) {
      return "생성할 블록이 없습니다";
    }

    const inputBlocks = blocks.filter((b) => b.type === "input");
    const layerBlocks = blocks.filter((b) => b.type !== "input");

    if (inputBlocks.length === 0) {
      return "입력 블록이 필요합니다";
    }

    if (layerBlocks.length === 0) {
      return "최소 하나의 레이어 블록이 필요합니다";
    }

    return null;
  }
}
