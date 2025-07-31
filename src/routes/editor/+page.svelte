<script lang="ts">
  import Header from "$lib/components/canvas/Header.svelte";
  import SidebarLeft from "$lib/components/canvas/SidebarLeft.svelte";
  import Canvas from "$lib/components/canvas/Canvas.svelte";
  import SEO from "$lib/components/layout/SEO.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<SEO
  title="프로젝트 편집"
  description="프로젝트 편집기입니다. 나만의 레이어를 구성하여 AI 모델을 만들어 보세요."
/>

<Header logoHref="/" userEmail={data.authUser?.email} userName={data.authUser?.username} />

<!-- 헤더가 fixed이므로 padding-top: 60px; 추가 -->
<div class="w-full" style="display: flex; height: 100vh; padding-top: 60px;">
  <SidebarLeft
    isLoggedIn={!!data.authUser}
    sidebarOpen={data.editorSidebarOpen}
    models={data.models}
  />

  <div style="flex:1; position:relative;">
    <Canvas
      authUser={data.authUser}
      project={data.project}
      projectInfo={data.projectInfo}
      projectId={data.projectId}
    />
  </div>
</div>
