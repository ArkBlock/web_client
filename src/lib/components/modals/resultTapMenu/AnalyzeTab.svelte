<script>
  // @ts-nocheck
  import LogHeader from "$lib/components/modals/log/LogHeader.svelte";
  import LogOverview from "$lib/components/modals/log/LogOverview.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import * as Card from "$lib/components/ui/card/index.js";
  import * as Dialog from "$lib/components/ui/dialog/index.js";
  import { LucidePlus, LucideTrash2, X } from "@lucide/svelte";
  import { browser } from "$app/environment";

  export let handleClose = null;
  export let projectName = "학습 분석";
  export let projectId = null;
  export let userId = null;
  export let liveData = null;

  let savedLogs = [];
  let selectedLog = null;

  $: if (browser && liveData?.status === "complete") {
    loadSavedLogs();
  }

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

  const handleSelect = (id) => {
    selectedLog = savedLogs.find((l) => l.id === id);
  };
</script>

<div class="modal-content bg-muted" role="presentation" on:click|stopPropagation>
  <div class="modal-header">
    <h2>{projectName === "임시 저장" ? "분석" : projectName}</h2>
    <button class="close-button" on:click={handleClose}><X /></button>
  </div>

  <div class="modal-body">
    {#if savedLogs.length > 0}
      <Card.Root>
        <LogOverview log={savedLogs[0]} />
      </Card.Root>

      <Card.Root>
        {#if selectedLog}
          <LogOverview log={selectedLog} />

          <Card.Footer class="flex-row-reverse">
            <Button variant="destructive" onclick={() => (selectedLog = null)}>
              <LucideTrash2 />
              제거
            </Button>
          </Card.Footer>
        {:else}
          <Dialog.Root>
            <Dialog.Trigger class="h-full">
              <Card.Content class="flex h-full cursor-pointer items-center justify-center">
                <div class="flex flex-col items-center gap-4">
                  <LucidePlus size={40} />
                  <p class="opacity-70">비교할 로그를 선택해 주세요.</p>
                </div>
              </Card.Content>
            </Dialog.Trigger>

            <Dialog.Content class="z-[2000] max-h-[80vh] overflow-y-auto">
              <Dialog.Header>
                <Dialog.Title>로그 목록</Dialog.Title>
                <Dialog.Description>비교할 로그를 선택해 주세요.</Dialog.Description>
              </Dialog.Header>

              <div class="flex flex-col gap-4">
                {#if savedLogs.length > 1}
                  {#each savedLogs.slice(1) as log (log.id)}
                    <button
                      class="bg-card cursor-pointer rounded-2xl p-6 hover:brightness-125"
                      on:click={() => handleSelect(log.id)}
                    >
                      <LogHeader
                        projectName={log.projectName}
                        statusList={[log.status]}
                        isOptimized={log.isOptimized}
                      />
                    </button>
                  {/each}
                {:else}
                  <h3 class="text-md p-8 text-center opacity-70">
                    비교할 로그가 없습니다. 학습을 진행해 보세요.
                  </h3>
                {/if}
              </div>
            </Dialog.Content>
          </Dialog.Root>
        {/if}
      </Card.Root>
    {:else}
      <h3 class="text-lg opacity-70">아직 로그가 없습니다.</h3>
    {/if}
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
