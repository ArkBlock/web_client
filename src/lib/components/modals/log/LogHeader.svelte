<script lang="ts">
  interface Props {
    projectName: string;
    statusList: string[];
  }

  let { projectName, statusList }: Props = $props();

  function getStatusColor(status: string) {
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

  function getStatusText(status: string) {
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

<div class="log-header">
  <h4 class="log-title">{projectName}</h4>
  <div class="flex gap-4">
    {#each statusList as status (status)}
      <span class="log-status {getStatusColor(status)}">
        {getStatusText(status)}
      </span>
    {/each}
  </div>
</div>

<style>
  .log-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
  }

  .log-title {
    margin: 0;
    font-size: 1.2rem;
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
</style>
