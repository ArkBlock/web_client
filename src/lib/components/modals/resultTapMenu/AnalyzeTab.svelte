<script>
  // @ts-nocheck
  import LogHeader from "$lib/components/modals/log/LogHeader.svelte";
  import LogLayerHistory from "$lib/components/modals/log/LogLayerHistory.svelte";
  import * as Card from "$lib/components/ui/card/index.js";
  import { onMount } from "svelte";
  import { LucidePlus, X } from "@lucide/svelte";

  export let handleClose = null;
  export let projectName = "학습 분석";
  export let projectId = null;
  export let userId = null;

  let savedLogs = [];
  let selectedLog = null;

  onMount(() => {
    loadSavedLogs();
  });

  function loadSavedLogs() {
    if (!userId) return;

    try {
      // 프로젝트 ID가 없으면 고정된 임시 프로젝트 ID 사용
      const projectIdToUse = projectId || "temp_project";
      const key = `training_logs_${userId}_${projectIdToUse}`;

      const stored = localStorage.getItem(key);

      if (stored) {
        savedLogs = JSON.parse(stored);
        // 최신 순으로 정렬
        savedLogs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      } else {
        savedLogs = [];
      }
    } catch (error) {
      console.error("로그 로드 실패:", error);
      savedLogs = [];
    }
  }

  const handleOpenSelect = () => {};
</script>

<div class="modal-content bg-muted" role="presentation" on:click|stopPropagation>
  <div class="modal-header">
    <h2>{projectName}</h2>
    <button class="close-button" on:click={handleClose}><X /></button>
  </div>

  <div class="modal-body">
    <Card.Root>
      <Card.Header>
        <Card.Title>
          <LogHeader {projectName} statusList={[savedLogs[0]?.status]} />
        </Card.Title>
      </Card.Header>

      <Card.Content class="flex h-full flex-col gap-4">
        <div class="border-border h-1/2 overflow-y-auto rounded-2xl border-2 p-4">
          <LogLayerHistory layerData={savedLogs[0]?.data?.model_summary} />
        </div>

        <p class="text-wrap break-all">{savedLogs[0]?.summary}</p>
      </Card.Content>
    </Card.Root>

    <Card.Root>
      {#if selectedLog}
        <Card.Header>
          <Card.Title>Card Title</Card.Title>
          <Card.Description>Card Description</Card.Description>
        </Card.Header>
        <Card.Content>
          <p>Card Content</p>
        </Card.Content>
      {:else}
        <Card.Content
          class="flex h-full cursor-pointer items-center justify-center"
          on:click={handleOpenSelect}
        >
          <div class="flex flex-col items-center gap-4">
            <LucidePlus size={40} />
            <p class="opacity-70">비교할 로그를 선택해 주세요.</p>
          </div>
        </Card.Content>
      {/if}
    </Card.Root>
  </div>
</div>

<style>
  .modal-content {
    width: min(98vw, 1200px);
    max-width: 1200px;
    min-width: 320px;
    height: min(95vh, 1100px);
    min-height: 320px;
    border-radius: 12px;
    box-shadow: 0 5px 20px rgba(0, 0, 0, 0.3);
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .modal-header {
    padding: 16px 24px;
    border-bottom: 1px solid var(--border);
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-shrink: 0;
  }

  .modal-header h2 {
    margin: 0;
    font-size: 1.5rem;
  }

  .close-button {
    background: none;
    border: none;
    cursor: pointer;
    padding: 4px;
    line-height: 1;
  }

  .modal-body {
    flex-grow: 1;
    padding: 24px;
    overflow-y: auto;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1rem;
    min-width: 0;
    min-height: 0;
  }
</style>
