// src/lib/blockRunes.ts - Svelte 5 runes를 사용한 블록 상태 관리

import type { Block, BlockState } from "./types.svelte.js";
import { blockTemplates } from "./blockTemplates.svelte.js";

// Svelte 5 runes를 사용한 상태 관리
class BlockRune {
  // 반응형 상태 정의
  state = $state<BlockState>({
    blocks: [],
    connections: [],
    selectedBlock: null,
    blockCounter: 0
  });

  // 블록 추가
  addBlock = (type: string) => {
    const template = blockTemplates[type];
    if (!template) return;

    const newBlock: Block = {
      id: ++this.state.blockCounter,
      type: type,
      x: 100 + Math.random() * 200,
      y: 100 + Math.random() * 200,
      options: {}
    };

    // 기본값 설정
    Object.keys(template.options).forEach(([key, optionDefinition]) => {
      newBlock.options[key] = optionDefinition;
    });

    this.state.blocks.push(newBlock);
    console.log("블록 추가:", newBlock);
  };

  // 블록 제거
  removeBlock = (id: number) => {
    this.state.blocks = this.state.blocks.filter((b) => b.id !== id);
    this.state.connections = this.state.connections.filter((c) => c.from !== id && c.to !== id);
    if (this.state.selectedBlock?.id === id) {
      this.state.selectedBlock = null;
    }
  };

  // 블록 선택
  selectBlock = (block: Block) => {
    this.state.selectedBlock = block;
  };

  // 모든 블록 초기화
  clearBlocks = () => {
    this.state.blocks = [];
    this.state.connections = [];
    this.state.selectedBlock = null;
    this.state.blockCounter = 0;
  };

  // 예제 블록 추가
  addExampleBlocks = () => {
    this.addBlock("input");
    this.addBlock("dense");
    this.addBlock("dense");
  };
}

// 싱글톤 인스턴스 생성
export const blockRune = new BlockRune();
