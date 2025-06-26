<script lang="ts">
  import "$lib/assets/styles/app.css";

  let { children } = $props();
</script>

<svelte:head>
  <title>블록 코딩으로 AI 레이어 구성 프로젝트</title>
</svelte:head>

<main class="flex flex-col">
  {@render children()}
</main>
