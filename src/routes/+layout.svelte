<script lang="ts">
  import { ModeWatcher } from "mode-watcher";

  import "$lib/assets/styles/app.css";

  let { children } = $props();
</script>

<ModeWatcher />

<main class="flex flex-col items-center">
  {@render children()}
</main>
