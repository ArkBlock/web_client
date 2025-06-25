<script lang="ts">
  import BlockCodePaletteSidebar from "$lib/components/block/BlockCodePaletteSidebar.svelte";
  import DnDProvider from "$lib/components/block/DnDProvider.svelte";
  import * as Sidebar from "$lib/components/ui/sidebar/index.js";
  import { SvelteFlowProvider } from "@xyflow/svelte";

  let { children } = $props();
</script>

<SvelteFlowProvider>
  <DnDProvider>
    <Sidebar.Provider>
      <BlockCodePaletteSidebar />

      <Sidebar.Inset>
        <main class="h-full">
          {@render children?.()}
        </main>
      </Sidebar.Inset>
    </Sidebar.Provider>
  </DnDProvider>
</SvelteFlowProvider>
