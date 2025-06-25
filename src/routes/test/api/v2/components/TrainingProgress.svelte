<!-- 학습 진행도 표시 -->
<script lang="ts">
  import type { ProgressData } from "../lib/types.js";
  import { formatDuration, getProgressPercentage, getBatchProgress } from "../lib/utils.js";

  export let currentProgress: ProgressData | null;
  export let showDetailedMetrics: boolean = false;

  // Reactive declarations for calculated values
  $: progressPercentage = getProgressPercentage(currentProgress);
  $: batchProgressPercentage = getBatchProgress(currentProgress);
  $: currentEpochIndex = currentProgress ? currentProgress.epochs - 1 : -1;
  $: currentLoss = currentProgress?.loss[currentEpochIndex];
  $: currentAcc = currentProgress?.acc[currentEpochIndex];
  $: currentValLoss = currentProgress?.val_loss[currentEpochIndex];
  $: currentValAcc = currentProgress?.val_acc[currentEpochIndex];
  $: currentBatch = currentProgress?.batches[currentEpochIndex] || 0;
</script>

{#if currentProgress}
  <div class="mb-6 rounded-lg border bg-white p-6">
    <h2 class="mb-4 flex items-center gap-2 text-xl font-semibold">
      📊 실시간 학습 진행도
      <button
        class="rounded bg-gray-100 px-3 py-1 text-sm hover:bg-gray-200"
        on:click={() => (showDetailedMetrics = !showDetailedMetrics)}
      >
        {showDetailedMetrics ? "간단히" : "상세히"}
      </button>
    </h2>

    <!-- 에포크 진행도 -->
    <div class="mb-4">
      <div class="mb-2 flex items-center justify-between">
        <span class="font-medium">에포크 진행도</span>
        <span class="text-sm text-gray-600">
          {currentProgress.epochs}/{currentProgress.total_epochs} ({progressPercentage.toFixed(1)}%)
        </span>
      </div>
      <div class="h-2 w-full rounded-full bg-gray-200">
        <div
          class="h-2 rounded-full bg-blue-500 transition-all duration-300"
          style="width: {progressPercentage}%"
        ></div>
      </div>
    </div>

    <!-- 배치 진행도 -->
    <div class="mb-4">
      <div class="mb-2 flex items-center justify-between">
        <span class="font-medium">현재 에포크 배치 진행도</span>
        <span class="text-sm text-gray-600">
          {currentBatch}/{currentProgress.total_batches} ({batchProgressPercentage.toFixed(1)}%)
        </span>
      </div>
      <div class="h-2 w-full rounded-full bg-gray-200">
        <div
          class="h-2 rounded-full bg-green-500 transition-all duration-300"
          style="width: {batchProgressPercentage}%"
        ></div>
      </div>
    </div>

    <!-- 현재 메트릭 -->
    <div class="mb-4 grid grid-cols-2 gap-4 md:grid-cols-4">
      <div class="rounded bg-gray-50 p-3 text-center">
        <div class="text-sm text-gray-600">손실 (Loss)</div>
        <div class="text-lg font-bold text-red-600">
          {currentLoss?.toFixed(4) || "N/A"}
        </div>
      </div>
      <div class="rounded bg-gray-50 p-3 text-center">
        <div class="text-sm text-gray-600">정확도 (Acc)</div>
        <div class="text-lg font-bold text-blue-600">
          {currentAcc ? (currentAcc * 100).toFixed(2) + "%" : "N/A"}
        </div>
      </div>
      <div class="rounded bg-gray-50 p-3 text-center">
        <div class="text-sm text-gray-600">검증 손실</div>
        <div class="text-lg font-bold text-orange-600">
          {currentValLoss?.toFixed(4) || "N/A"}
        </div>
      </div>
      <div class="rounded bg-gray-50 p-3 text-center">
        <div class="text-sm text-gray-600">검증 정확도</div>
        <div class="text-lg font-bold text-green-600">
          {currentValAcc ? (currentValAcc * 100).toFixed(2) + "%" : "N/A"}
        </div>
      </div>
    </div>

    <!-- 상세 메트릭 테이블 -->
    {#if showDetailedMetrics}
      <div class="mt-4 overflow-x-auto">
        <table class="w-full border-collapse border border-gray-300 text-sm">
          <thead>
            <tr class="bg-gray-100">
              <th class="border border-gray-300 px-2 py-1">에포크</th>
              <th class="border border-gray-300 px-2 py-1">배치</th>
              <th class="border border-gray-300 px-2 py-1">손실</th>
              <th class="border border-gray-300 px-2 py-1">정확도</th>
              <th class="border border-gray-300 px-2 py-1">검증 손실</th>
              <th class="border border-gray-300 px-2 py-1">검증 정확도</th>
              <th class="border border-gray-300 px-2 py-1">소요 시간</th>
            </tr>
          </thead>
          <tbody>
            <!-- eslint-disable -->
            {#each Array(currentProgress.total_epochs) as _, i}
              <tr class={i < currentProgress.epochs ? "bg-white" : "bg-gray-50"}>
                <td class="border border-gray-300 px-2 py-1 text-center">{i + 1}</td>
                <td class="border border-gray-300 px-2 py-1 text-center">
                  {currentProgress.batches[i] || "-"}/{currentProgress.total_batches}
                </td>
                <td class="border border-gray-300 px-2 py-1 text-center">
                  {currentProgress.loss[i]?.toFixed(4) || "-"}
                </td>
                <td class="border border-gray-300 px-2 py-1 text-center">
                  {currentProgress.acc[i] ? (currentProgress.acc[i] * 100).toFixed(2) + "%" : "-"}
                </td>
                <td class="border border-gray-300 px-2 py-1 text-center">
                  {currentProgress.val_loss[i]?.toFixed(4) || "-"}
                </td>
                <td class="border border-gray-300 px-2 py-1 text-center">
                  {currentProgress.val_acc[i]
                    ? (currentProgress.val_acc[i] * 100).toFixed(2) + "%"
                    : "-"}
                </td>
                <td class="border border-gray-300 px-2 py-1 text-center">
                  {currentProgress.epoch_total_durations[i]
                    ? formatDuration(currentProgress.epoch_total_durations[i])
                    : "-"}
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
{/if}
