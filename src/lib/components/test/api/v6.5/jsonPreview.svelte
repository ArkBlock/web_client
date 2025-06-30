<!-- src/lib/JsonPreview.svelte - JSON 미리보기 컴포넌트 (Svelte 5) -->
<script lang="ts">
  import { blockRune } from "$lib/scripts/test/api/v6.5/blockRunes.svelte.js";
  import { getJSONPreview } from "$lib/scripts/test/api/v6.5/jsonGenerator.svelte.js";
  import type { TrainingConfig } from "$lib/scripts/test/api/v6.5/types.svelte.js";

  // Props를 $props()로 정의
  let { config }: { config: TrainingConfig } = $props();

  // $derived를 사용하여 반응형으로 JSON 미리보기 생성
  const jsonPreview = $derived(() => getJSONPreview(blockRune.state.blocks, config));
</script>

<div>
  <h2 class="mb-3 text-xl font-semibold">생성된 JSON 구조</h2>
  <div class="rounded-lg border bg-gray-100 p-4">
    <pre class="overflow-auto text-sm whitespace-pre-wrap">{jsonPreview}</pre>
  </div>
</div>
