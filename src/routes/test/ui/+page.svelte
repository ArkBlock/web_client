<script>
  import SidebarLeft from "$lib/components/test/ui/SidebarLeft.svelte";
  import Canvas from "$lib/components/test/ui/canvas/Canvas.svelte";
</script>

<div style="display: flex; height: 100vh;">
  <SidebarLeft />
  <div style="flex:1; position:relative;">
    <Canvas />
  </div>
</div>
