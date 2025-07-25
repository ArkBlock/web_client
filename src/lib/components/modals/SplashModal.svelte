<script lang="ts">
  import { goto } from "$app/navigation";
  import AnimatedLogo from "$lib/components/layout/AnimatedLogo.svelte";
  import { LucideLoaderCircle } from "@lucide/svelte";
  import { onMount } from "svelte";

  interface Props {
    href?: string;
    delay?: number;
  }

  let { href = "/editor", delay = 6_000 }: Props = $props();

  onMount(() => {
    let delayTask = setTimeout(() => {
      goto(href);
    }, delay);

    return () => {
      clearTimeout(delayTask);
    };
  });
</script>

<div
  class="bg-background fixed top-0 left-0 z-100 h-screen w-screen animate-[slide-down_0.3s_ease-out] shadow-2xl"
>
  <div class="flex h-full w-full flex-col items-center justify-center gap-16">
    <AnimatedLogo />

    <LucideLoaderCircle class="size-12 animate-spin" />
  </div>
</div>

<style>
  :global {
    @keyframes slide-down {
      0% {
        transform: translateY(-100rem);
      }

      100% {
        transform: translateY(0);
      }
    }
  }
</style>
