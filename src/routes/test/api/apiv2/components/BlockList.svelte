<!-- 블록목록UI -->
<script lang="ts">
  import type { Block } from "../lib/types.js";
  import { BLOCK_TEMPLATES } from "../lib/constants/blockTemplates.js";

  export let blocks: Block[];
  export let selectedBlock: Block | null;
  export let onSelectBlock: (block: Block) => void;
  export let onRemoveBlock: (id: number) => void;
</script>

<div class="mb-6">
  <h2 class="mb-3 text-xl font-semibold">📦 현재 블록 ({blocks.length}개)</h2>
  <div class="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
    {#each blocks as block (block.id)}
      <div
        class="cursor-pointer rounded-lg border p-3 transition-colors hover:bg-gray-50 {selectedBlock?.id ===
        block.id
          ? 'border-blue-500 bg-blue-50'
          : 'border-gray-300'}"
        role="button"
        tabindex="0"
        on:click={() => onSelectBlock(block)}
        on:keydown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            onSelectBlock(block);
          }
        }}
      >
        <div class="flex items-center justify-between">
          <span class="font-medium">{BLOCK_TEMPLATES[block.type]?.title || block.type}</span>
          <button
            class="ml-2 p-1 text-red-500 transition-colors hover:text-red-700"
            on:click|stopPropagation={() => onRemoveBlock(block.id)}
            title="블록 삭제"
          >
            ✕
          </button>
        </div>
        <div class="mt-1 text-sm text-gray-600">
          ID: {block.id} | Type: {block.type}
        </div>
      </div>
    {/each}
  </div>
</div>
