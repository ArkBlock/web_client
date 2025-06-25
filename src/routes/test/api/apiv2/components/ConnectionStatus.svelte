<!-- 연결상태 표시 -->
 <script lang="ts">
  import type { TrainingStatus } from '../lib/types.js';
  
  export let isConnected: boolean;
  export let runId: string | null;
  export let trainingStatus: TrainingStatus;
  
  // Reactive declarations for status text
  $: connectionText = isConnected ? "연결됨" : "연결 안됨";
  $: connectionClass = isConnected ? 'border-green-300 bg-green-50' : 'border-gray-300 bg-gray-50';
  $: connectionDotClass = isConnected ? 'bg-green-500' : 'bg-red-500';
  
  $: trainingText = trainingStatus === 'waiting' ? '대기 중' :
                   trainingStatus === 'initializing' ? '초기화 중' :
                   trainingStatus === 'training' ? '학습 중' :
                   trainingStatus === 'completed' ? '학습 완료' : '오류';
                   
  $: trainingClass = trainingStatus === 'training' ? 'border-blue-300 bg-blue-50' : 
                    trainingStatus === 'completed' ? 'border-green-300 bg-green-50' :
                    trainingStatus === 'error' ? 'border-red-300 bg-red-50' : 'border-gray-300 bg-gray-50';
                    
  $: trainingDotClass = trainingStatus === 'training' ? 'bg-blue-500 animate-pulse' : 
                       trainingStatus === 'completed' ? 'bg-green-500' :
                       trainingStatus === 'error' ? 'bg-red-500' : 'bg-gray-500';
</script>

<div class="mb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
  <!-- WebSocket 연결 상태 -->
  <div class="rounded-lg border p-4 {connectionClass}">
    <div class="flex items-center gap-3">
      <div class="h-3 w-3 rounded-full {connectionDotClass}"></div>
      <span class="font-medium">웹소켓: {connectionText}</span>
    </div>
    {#if runId}
      <div class="mt-2 text-sm text-gray-600">Run ID: {runId}</div>
    {/if}
  </div>

  <!-- 학습 상태 -->
  <div class="rounded-lg border p-4 {trainingClass}">
    <div class="flex items-center gap-3">
      <div class="h-3 w-3 rounded-full {trainingDotClass}"></div>
      <span class="font-medium">{trainingText}</span>
    </div>
  </div>
</div>
