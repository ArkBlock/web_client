<script lang="ts">
  import { Button } from "$lib/components/ui/button/index.js";
  import SunIcon from "@lucide/svelte/icons/sun";
  import MoonIcon from "@lucide/svelte/icons/moon";
  import { toggleMode } from "mode-watcher";
  import { cn } from "$lib/utils";

  interface Props {
    class?: string;
  }

  let { class: className }: Props = $props();
</script>

<Button variant="ghost" class={cn("text-foreground", className)} onclick={toggleMode}>
  <SunIcon class="size-6 scale-100 rotate-0 !transition-all dark:scale-0 dark:-rotate-90" />
  <MoonIcon
    class="absolute size-6 scale-0 rotate-90 !transition-all dark:scale-100 dark:rotate-0"
  />
  <span class="sr-only">테마 전환</span>
</Button>
