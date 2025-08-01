<script lang="ts">
  import { Toaster } from "$lib/components/ui/sonner/index.js";
  import { ModeWatcher } from "mode-watcher";

  import "$lib/assets/styles/app.css";

  let { children } = $props();
</script>

<ModeWatcher />

<Toaster position="top-right" richColors />

<main class="flex flex-col items-center">
  {@render children()}
</main>
