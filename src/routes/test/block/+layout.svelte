<script lang="ts">
  import BlockCodePaletteSidebar from "$lib/components/block/BlockCodePaletteSidebar.svelte";
  import * as Sidebar from "$lib/components/ui/sidebar/index.js";

  let { children } = $props();
</script>

<Sidebar.Provider>
  <BlockCodePaletteSidebar />

  <Sidebar.Inset>
    <main class="h-full">
      {@render children?.()}
    </main>
  </Sidebar.Inset>
</Sidebar.Provider>
