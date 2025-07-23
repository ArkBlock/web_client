<script lang="ts">
  import { ModeWatcher } from "mode-watcher";

  import "$lib/assets/styles/app.css";

  let { children } = $props();
</script>

<svelte:head>
  <title>ArkBlock - 아크 블록</title>
</svelte:head>

<ModeWatcher />

<main class="flex flex-col items-stretch">
  {@render children()}
</main>
