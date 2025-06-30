<!-- src/lib/BlockList.svelte - 블록 목록 컴포넌트 (Svelte 5) -->
<script lang="ts">
  import { blockRune } from "$lib/scripts/test/api/v6.5/blockRunes.svelte.js";
  import { blockTemplates } from "$lib/scripts/test/api/v6.5/blockTemplates.svelte";

  // 블록 템플릿 배열로 변환 - $derived 사용
  const blockTemplateEntries = $derived(Object.entries(blockTemplates));
</script>

<div class="space-y-6">
  <!-- 블록 템플릿 -->
  <div>
    <h2 class="mb-3 text-xl font-semibold">블록 템플릿</h2>
    <div class="flex flex-wrap gap-2">
      {#each blockTemplateEntries as [type, template] (type)}
        <button
          class="rounded bg-blue-500 px-4 py-2 text-white hover:bg-blue-600"
          onclick={() => blockRune.addBlock(type)}
        >
          {template.title}
        </button>
      {/each}
    </div>
  </div>

  <!-- 현재 블록 목록 -->
  <div>
    <h2 class="mb-3 text-xl font-semibold">현재 블록 ({blockRune.state.blocks.length}개)</h2>
    <div class="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
      {#each blockRune.state.blocks as block (block.id)}
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div
          class="cursor-pointer rounded-lg border p-3 hover:bg-gray-50 {blockRune.state
            .selectedBlock?.id === block.id
            ? 'border-blue-500 bg-blue-50'
            : 'border-gray-300'}"
          onclick={() => blockRune.selectBlock(block)}
        >
          <div class="flex items-center justify-between">
            <span class="font-medium">{blockTemplates[block.type]?.title || block.type}</span>
            <button
              class="text-xl font-bold text-red-500 hover:text-red-700"
              onclick={(e) => {
                e.stopPropagation();
                blockRune.removeBlock(block.id);
              }}
            >
              ×
            </button>
          </div>
          <div class="mt-1 text-sm text-gray-600">
            ID: {block.id} | Type: {block.type}
          </div>
        </div>
      {/each}
    </div>
  </div>
</div>
