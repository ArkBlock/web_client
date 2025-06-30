<!-- src/routes/+page.svelte - 메인 페이지 (Svelte 5) -->
<script lang="ts">
  import { onMount } from "svelte";
  import { blockRune } from "$lib/scripts/test/api/v6.5/blockRunes.svelte.js";
  import { modalRune } from "$lib/scripts/test/api/v6.5/modalRunes.svelte.js";
  import { WebSocketService } from "$lib/scripts/test/api/v6.5/webSocketService.svelte";
  import { generateBlockJSON } from "$lib/scripts/test/api/v6.5/jsonGenerator.svelte.js";
  import type { TrainingConfig } from "$lib/scripts/test/api/v6.5/types.svelte.js";

  // 컴포넌트 임포트
  import BlockList from "$lib/components/test/api/v6.5/blockList.svelte";
  import SettingsPanel from "$lib/components/test/api/v6.5/settingsPanel.svelte";
  import TrainingModal from "$lib/components/test/api/v6.5/trainingModal.svelte";
  import JsonPreview from "$lib/components/test/api/v6.5/jsonPreview.svelte";

  /* eslint-disable */

  // 학습 설정 - $state로 반응형 상태 관리
  let config = $state<TrainingConfig>({
    epochs: 10,
    batchSize: 128
  });

  // WebSocket 서비스 인스턴스
  let wsService: WebSocketService;

  // 학습 시작 함수
  async function startTraining() {
    // 블록 유효성 검사
    try {
      generateBlockJSON(blockRune.state.blocks, config);
    } catch (error) {
      alert(`❌ 블록 구성 오류: ${(error as Error).message}`);
      return;
    }

    // 모달 열기 및 상태 초기화
    modalRune.openModal();

    try {
      // WebSocket 서비스로 학습 시작
      const projectData = generateBlockJSON(blockRune.state.blocks, config);
      await wsService.startTraining(projectData);
    } catch (error) {
      modalRune.setBaseContent(`❌ 학습 시작 오류: ${error}`);
      modalRune.setTrainingState(false);
      console.error("학습 시작 오류:", error);
    }
  }

  // 모달 닫기 함수 (WebSocket 연결도 해제)
  export function handleCloseModal() {
    modalRune.closeModal();
    if (wsService) {
      wsService.disconnect();
    }
  }

  // 브라우저 종료 시 WebSocket 연결 해제
  function handleBeforeUnload() {
    if (wsService) {
      wsService.disconnect();
    }
  }

  // 컴포넌트 마운트
  onMount(() => {
    console.log("컴포넌트 초기화 완료");

    // WebSocket 서비스 초기화
    wsService = new WebSocketService();

    // 예제 블록 추가
    blockRune.addExampleBlocks();

    // 브라우저 종료 이벤트 리스너 추가
    window.addEventListener("beforeunload", handleBeforeUnload);

    // 클린업 함수 반환
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      if (wsService) {
        wsService.disconnect();
      }
    };
  });
</script>

<div class="container mx-auto p-4">
  <h1 class="mb-6 text-3xl font-bold">블록 기반 머신러닝 학습 시스템</h1>

  <!-- 블록 목록 컴포넌트 -->
  <div class="mb-6">
    <BlockList />
  </div>

  <!-- 설정 패널 컴포넌트 -->
  <div class="mb-6">
    <SettingsPanel {config} />
  </div>

  <!-- 학습하기 버튼 -->
  <div class="mb-6 text-center">
    <button
      class="rounded-lg bg-green-500 px-8 py-4 text-xl font-bold text-white hover:bg-green-600 disabled:opacity-50"
      onclick={startTraining}
      disabled={modalRune.state.isTraining}
    >
      {modalRune.state.isTraining ? "🔄 학습 중..." : "🚀 학습하기"}
    </button>
  </div>

  <!-- JSON 미리보기 컴포넌트 -->
  <div class="mb-6">
    <JsonPreview {config} />
  </div>
</div>

<!-- 학습 모달 컴포넌트 -->
<TrainingModal />

<style>
  :global(html) {
    font-family:
      "Inter",
      -apple-system,
      BlinkMacSystemFont,
      "Segoe UI",
      Roboto,
      sans-serif;
  }
</style>
