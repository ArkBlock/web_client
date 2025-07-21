<script lang="ts">
  import { ModeWatcher } from "mode-watcher";

  import "$lib/assets/styles/app.css";

  let { children } = $props();
</script>

<svelte:head>
  <title>ArkBlock</title>
</svelte:head>

<ModeWatcher modeStorageKey="theme-mode" themeStorageKey="theme-theme" />

<main class="flex flex-col">
  {@render children()}
</main>
