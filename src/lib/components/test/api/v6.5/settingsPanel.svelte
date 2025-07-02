<!-- src/lib/SettingsPanel.svelte - 설정 패널 컴포넌트 (Svelte 5) -->
<script lang="ts">
  import type { TrainingConfig } from "$lib/scripts/test/api/v6.5/types.svelte.js";

  // Props를 $props()로 정의
  let { config }: { config: TrainingConfig } = $props();
</script>

<div class="rounded-lg border p-4">
  <h2 class="mb-3 text-xl font-semibold">학습 설정</h2>

  <!-- 사용자 설정 가능한 항목 -->
  <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
    <div>
      <!-- svelte-ignore a11y_label_has_associated_control -->
      <label class="mb-1 block text-sm font-medium">에포크</label>
      <input
        type="number"
        bind:value={config.epochs}
        min="1"
        max="100"
        class="w-full rounded border p-2"
      />
    </div>
    <div>
      <!-- svelte-ignore a11y_label_has_associated_control -->
      <label class="mb-1 block text-sm font-medium">배치 크기</label>
      <input
        type="number"
        bind:value={config.batchSize}
        min="1"
        max="1024"
        class="w-full rounded border p-2"
      />
    </div>
  </div>
</div>
