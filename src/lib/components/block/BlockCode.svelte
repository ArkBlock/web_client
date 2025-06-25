<script lang="ts">
  import BlockCodeFlow from "$lib/components/block/BlockCodeFlow.svelte";
  import DnDProvider from "$lib/components/block/DnDProvider.svelte";
  import { SvelteFlowProvider } from "@xyflow/svelte";
  import type { Snippet } from "svelte";

  interface Props {
    topLeftPanel?: Snippet;
  }

  let { topLeftPanel }: Props = $props();
</script>

<SvelteFlowProvider>
  <DnDProvider>
    <BlockCodeFlow {topLeftPanel} />
  </DnDProvider>
</SvelteFlowProvider>
