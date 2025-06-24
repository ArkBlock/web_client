<script lang="ts">
  import BlockCode from "$lib/components/block/BlockCode.svelte";
  import * as Sidebar from "$lib/components/ui/sidebar/index.js";
</script>

<BlockCode>
  {#snippet topLeftPanel()}
    <Sidebar.Trigger />
  {/snippet}
</BlockCode>
