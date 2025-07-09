<script>
  // 메인페이지 (블럭 편집기)
  import Header from "$lib/components/Header.svelte";
  import SidebarLeft from "$lib/components/test/ui/SidebarLeft.svelte";
  import Canvas from "$lib/components/test/ui/canvas/Canvas.svelte";
</script>

<Header logoText="Ark-Block" userEmail="로그인한@사용자명.com" />

<!-- 헤더가 fixed이므로 padding-top: 60px; 추가 -->
<div style="display: flex; height: 100vh; padding-top: 60px;">
  <SidebarLeft />
  <div style="flex:1; position:relative;">
    <Canvas />
  </div>
</div>
