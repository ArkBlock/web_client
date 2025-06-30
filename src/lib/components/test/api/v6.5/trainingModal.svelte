<!-- src/lib/TrainingModal.svelte - 학습 모달 컴포넌트 (Svelte 5) -->
<script lang="ts">
  import { modalRune } from "$lib/scripts/test/api/v6.5/modalRunes.svelte.js";
</script>

{#if modalRune.state.showModal}
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-white/15 backdrop-blur-sm">
    <div class="relative max-h-[80vh] w-full max-w-lg overflow-auto rounded-lg bg-white p-6">
      <!-- 모달 헤더 -->
      <div class="mb-4 flex items-center justify-between">
        <h3 class="text-lg font-semibold">학습 진행 상황</h3>
        <button
          class="text-2xl font-bold text-gray-500 hover:text-gray-700"
          onclick={modalRune.closeModal}
        >
          ×
        </button>
      </div>

      <!-- 모달 내용 - $derived를 사용한 자동 업데이트 -->
      <div class="rounded-lg border bg-gray-50 p-4">
        <pre class="text-sm whitespace-pre-wrap">{modalRune.content}</pre>
      </div>

      <!-- 로딩 인디케이터 -->
      {#if modalRune.state.isTraining}
        <div class="mt-4 flex items-center justify-center">
          <div
            class="h-8 w-8 animate-spin rounded-full border-4 border-blue-500 border-t-transparent"
          ></div>
          <span class="ml-2 text-sm text-gray-600">처리 중...</span>
        </div>
      {/if}
    </div>
  </div>
{/if}
