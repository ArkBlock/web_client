<!-- 블록템플릿UI -->
 <script lang="ts">
  import { BLOCK_TEMPLATES } from '../lib/constants/blockTemplates.js';
  
  export let onAddBlock: (type: string) => void;
  export let onClearAllBlocks: () => void;
</script>

<div class="mb-6">
  <h2 class="mb-3 text-xl font-semibold">🧩 블록 템플릿</h2>
  <div class="flex flex-wrap gap-2">
    {#each Object.entries(BLOCK_TEMPLATES) as [type, template]}
      <button
        class="rounded bg-blue-500 px-4 py-2 text-white hover:bg-blue-600 transition-colors"
        on:click={() => onAddBlock(type)}
      >
        {template.title}
      </button>
    {/each}
    <button
      class="rounded bg-red-500 px-4 py-2 text-white hover:bg-red-600 transition-colors"
      on:click={onClearAllBlocks}
    >
      🗑️ 모두 삭제
    </button>
  </div>
</div>
