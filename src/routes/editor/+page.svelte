<script lang="ts">
  import Header from "$lib/components/canvas/Header.svelte";
  import SidebarLeft from "$lib/components/canvas/SidebarLeft.svelte";
  import Canvas from "$lib/components/canvas/Canvas.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<Header logoHref="/" userEmail={data.authUser?.email} userName={data.authUser?.username} />

<!-- 헤더가 fixed이므로 padding-top: 60px; 추가 -->
<div class="w-full" style="display: flex; height: 100vh; padding-top: 60px;">
  <SidebarLeft
    isLoggedIn={!!data.authUser}
    sidebarOpen={data.editorSidebarOpen}
    models={data.models}
  />

  <div style="flex:1; position:relative;">
    <Canvas authUser={data.authUser} project={data.project} projectId={data.projectId} />
  </div>
</div>
