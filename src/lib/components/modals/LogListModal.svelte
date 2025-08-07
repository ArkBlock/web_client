<script>
  // @ts-nocheck
  import { onMount } from "svelte";
  import { createEventDispatcher } from "svelte";
  import { X, Folder, FileText, Calendar, Clock, Trash2, RefreshCw, Layers } from "@lucide/svelte";
  import { browser } from "$app/environment";
  import LayerHistory from "./LayerHistory.svelte";
  import ConfirmationModal from "./ConfirmationModal.svelte";

  export let open = false;
  export let userId = "";
  export let projectId = "";

  const dispatch = createEventDispatcher();

  let showLayerHistoryModal = false;
  let selectedLayerData = null;
  let showDeleteConfirmModal = false;
  let logToDelete = null;

  let savedLogs = [];

  onMount(() => {
    if (browser) {
      loadSavedLogs();
    }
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

  // 모달이 열릴 때마다 로그 새로고침
  $: if (open && userId) {
    loadSavedLogs();
  }

  function handleClose() {
    dispatch("close");
  }

  function handleLogClick(log) {
    dispatch("selectLog", { log });
  }

  function handleDeleteLog(event, log) {
    event.stopPropagation();
    logToDelete = log;
    showDeleteConfirmModal = true;
  }

  function handleDeleteConfirm() {
    if (logToDelete) {
      savedLogs = savedLogs.filter((log) => log.id !== logToDelete.id);

      if (browser) {
        try {
          // loadSavedLogs와 동일한 키 사용
          const projectIdToUse = projectId || "temp_project";
          const key = `training_logs_${userId}_${projectIdToUse}`;
          localStorage.setItem(key, JSON.stringify(savedLogs));
        } catch (error) {
          console.error("로그 삭제 실패:", error);
        }
      }
      logToDelete = null;
    }
    showDeleteConfirmModal = false;
  }

  function handleDeleteCancel() {
    logToDelete = null;
    showDeleteConfirmModal = false;
  }

  function handleLayerHistory(event, log) {
    event.stopPropagation();
    console.log("레이어 히스토리 요청:", log);
    console.log("모델 요약 데이터:", log.data?.model_summary);
    selectedLayerData = log.data?.model_summary || null;
    showLayerHistoryModal = true;
  }

  function handleLayerHistoryClose() {
    showLayerHistoryModal = false;
    selectedLayerData = null;
  }

  function formatDate(timestamp) {
    const date = new Date(timestamp);
    return date.toLocaleDateString("ko-KR", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function formatDuration(seconds) {
    if (!seconds) return "N/A";
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}분 ${remainingSeconds}초`;
  }

  function getStatusColor(status) {
    switch (status) {
      case "completed":
        return "text-green-600";
      case "failed":
        return "text-red-600";
      case "running":
        return "text-blue-600";
      default:
        return "text-gray-600";
    }
  }

  function getStatusText(status) {
    switch (status) {
      case "completed":
        return "완료";
      case "failed":
        return "실패";
      case "running":
        return "진행중";
      default:
        return "알 수 없음";
    }
  }
</script>

{#if open}
  <div class="modal-backdrop">
    <div class="modal-content bg-background border-border border" role="dialog" aria-modal="true">
      <div class="modal-header">
        <div class="header-left">
          <Folder size={24} class="text-primary" />
          <h2>학습 로그</h2>
        </div>
        <div class="header-actions">
          <button class="action-button" on:click={loadSavedLogs} title="새로고침">
            <RefreshCw size={20} />
          </button>
          <button class="close-button" on:click={handleClose} title="닫기">
            <X size={20} />
          </button>
        </div>
      </div>

      <div class="modal-body">
        {#if savedLogs.length === 0}
          <div class="empty-state">
            <FileText size={48} class="text-muted-foreground" />
            <h3>학습 로그가 없습니다</h3>
            <p>학습을 완료하면 여기에 로그가 표시됩니다.</p>
          </div>
        {:else}
          <div class="logs-list">
            {#each savedLogs as log (log.id)}
              <div
                class="log-item"
                role="button"
                tabindex="0"
                on:click={() => handleLogClick(log)}
                on:keydown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleLogClick(log);
                  }
                }}
              >
                <div class="log-content">
                  <div class="log-header">
                    <h4 class="log-title">{log.projectName}</h4>
                    <span class="log-status {getStatusColor(log.status)}">
                      {getStatusText(log.status)}
                    </span>
                  </div>

                  <div class="log-details">
                    <div class="detail-item">
                      <Calendar size={14} />
                      <span>{formatDate(log.timestamp)}</span>
                    </div>

                    {#if log.totalTime}
                      <div class="detail-item">
                        <Clock size={14} />
                        <span>{formatDuration(log.totalTime)}</span>
                      </div>
                    {/if}

                    {#if log.epochs}
                      <div class="detail-item">
                        <span
                          >에포크: {log.epochs.length}/{log.totalEpochs || log.epochs.length}</span
                        >
                      </div>
                    {/if}
                  </div>
                </div>

                <div class="log-actions">
                  <button
                    class="action-button layer-button"
                    on:click={(e) => {
                      e.stopPropagation();
                      handleLayerHistory(e, log);
                    }}
                    title="레이어 구성 보기"
                    type="button"
                  >
                    <Layers size={16} />
                  </button>

                  <button
                    class="action-button delete-button"
                    on:click={(e) => {
                      e.stopPropagation();
                      handleDeleteLog(e, log);
                    }}
                    title="삭제"
                    type="button"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            {/each}
          </div>
        {/if}
      </div>
    </div>
  </div>

  <!-- 레이어 히스토리 모달 -->
  {#if showLayerHistoryModal}
    <LayerHistory open={true} layerData={selectedLayerData} on:close={handleLayerHistoryClose} />
  {/if}

  <!-- 삭제 확인 모달 -->
  <ConfirmationModal
    open={showDeleteConfirmModal}
    title="로그 삭제"
    message="이 학습 로그를 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다."
    on:confirm={handleDeleteConfirm}
    on:cancel={handleDeleteCancel}
  />
{/if}

<style>
  .modal-backdrop {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    background-color: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 9999;
    backdrop-filter: blur(4px);
  }

  .modal-content {
    width: 90vw;
    max-width: 800px;
    max-height: 80vh;
    border-radius: 12px;
    box-shadow: 0 20px 40px rgba(0, 0, 0, 0.15);
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .modal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 20px 24px;
    border-bottom: 1px solid var(--border);
    background-color: var(--background);
  }

  .header-actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .header-left {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .header-left h2 {
    margin: 0;
    font-size: 1.25rem;
    font-weight: 600;
    color: var(--foreground);
  }

  .close-button {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border: none;
    border-radius: 6px;
    background: transparent;
    color: var(--muted-foreground);
    cursor: pointer;
    transition: all 0.2s;
  }

  .close-button:hover {
    background-color: var(--muted);
    color: var(--foreground);
  }

  .modal-body {
    flex: 1;
    overflow-y: auto;
    padding: 0;
  }

  .empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 60px 20px;
    text-align: center;
    color: var(--muted-foreground);
  }

  .empty-state h3 {
    margin: 16px 0 8px 0;
    font-size: 1.125rem;
    font-weight: 600;
  }

  .empty-state p {
    margin: 0;
    font-size: 0.875rem;
  }

  .logs-container {
    padding: 16px;
  }

  .log-item {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 16px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--background);
    cursor: pointer;
    transition: all 0.2s;
    text-align: left;
    width: 100%;
    border: none;
    background: none;
  }

  .log-item:hover {
    background-color: var(--muted);
  }

  .log-item:focus {
    outline: 2px solid var(--primary);
    outline-offset: 2px;
  }

  .log-item:focus-visible {
    outline: 2px solid var(--primary);
    outline-offset: 2px;
  }

  .log-icon {
    flex-shrink: 0;
  }

  .log-content {
    flex: 1;
    min-width: 0;
  }

  .log-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
  }

  .log-title {
    margin: 0;
    font-size: 1rem;
    font-weight: 600;
    color: var(--foreground);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .log-status {
    font-size: 0.75rem;
    font-weight: 500;
    padding: 2px 8px;
    border-radius: 12px;
    background-color: var(--muted);
  }

  .log-details {
    display: flex;
    align-items: center;
    gap: 16px;
    flex-wrap: wrap;
  }

  .detail-item {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 0.875rem;
    color: var(--muted-foreground);
  }

  .log-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
  }

  .action-button {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border: none;
    border-radius: 6px;
    background: transparent;
    color: var(--muted-foreground);
    cursor: pointer;
    transition: all 0.2s;
  }

  .action-button:hover {
    background-color: var(--muted);
    color: var(--foreground);
  }

  .layer-button:hover {
    background-color: var(--primary);
    color: white;
  }

  .delete-button:hover {
    background-color: var(--destructive);
    color: white;
  }

  .text-green-600 {
    color: #059669;
  }

  .text-red-600 {
    color: #dc2626;
  }

  .text-blue-600 {
    color: #2563eb;
  }

  .text-gray-600 {
    color: #4b5563;
  }

  .text-primary {
    color: var(--primary);
  }

  .text-muted-foreground {
    color: var(--muted-foreground);
  }

  .bg-background {
    background-color: var(--background);
  }

  .bg-muted {
    background-color: var(--muted);
  }

  .border-border {
    border-color: var(--border);
  }

  .border-primary {
    border-color: var(--primary);
  }

  .border-destructive {
    border-color: var(--destructive);
  }
</style>
