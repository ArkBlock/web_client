<script lang="ts">
  // 메인페이지 (블럭 편집기)
  import Header from "$lib/components/test/ui/canvas/Header.svelte";
  import SidebarLeft from "$lib/components/test/ui/canvas/SidebarLeft.svelte";
  import Canvas from "$lib/components/test/ui/canvas/Canvas.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<Header userEmail={data.authUser?.email} userName={data.authUser?.username} />

<!-- 헤더가 fixed이므로 padding-top: 60px; 추가 -->
<div style="display: flex; height: 100vh; padding-top: 60px;">
  <SidebarLeft
    isLoggedIn={!!data.authUser}
    sidebarOpen={data.editorSidebarOpen}
    models={data.models}
  />

  <div style="flex:1; position:relative;">
    <Canvas authUser={data.authUser} project={data.project} projectId={data.projectId} />
  </div>
</div>
