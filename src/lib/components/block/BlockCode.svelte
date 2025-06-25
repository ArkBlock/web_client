<script lang="ts">
  import BlockCodeFlow from "$lib/components/block/BlockCodeFlow.svelte";
  import DnDProvider from "$lib/components/block/DnDProvider.svelte";
  import { SvelteFlowProvider } from "@xyflow/svelte";
</script>

<SvelteFlowProvider>
  <DnDProvider>
    <BlockCodeFlow />
  </DnDProvider>
</SvelteFlowProvider>
