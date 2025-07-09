<script>
  //@ts-nocheck
  import { goto } from "$app/navigation";
  import { onMount } from "svelte";
  import {
    FolderPlus,
    Search,
    UserCircle,
    Database,
    LayoutDashboard,
    Settings,
    MessageSquare,
    Folder,
    X
  } from "@lucide/svelte";
  import NewProjectModal from "$lib/components/NEWProjectModal.svelte";
  import logoImage from "$lib/assets/images/logo.svg";

  let projects = [];
  let showCreateModal = false;

  onMount(() => {
    // 2. 로컬 스토리지에 저장된 프로젝트만 불러오고, 예시 데이터는 생성하지 않습니다.
    const storedProjects = localStorage.getItem("my-projects");
    if (storedProjects) {
      projects = JSON.parse(storedProjects);
    }
  });

  // 3. 프로젝트 삭제 함수를 새로 만듭니다.
  function deleteProject(projectIdToDelete, event) {
    // 이벤트 버블링을 막아, 삭제 버튼 클릭 시 프로젝트가 열리는 것을 방지합니다.
    event.stopPropagation();

    // 사용자에게 삭제 여부를 확인받습니다.
    if (confirm("프로젝트가 완전히 삭제됩니다.")) {
      // projects 배열에서 해당 ID를 가진 프로젝트를 제외하고 새 배열을 만듭니다.
      const updatedProjects = projects.filter((p) => p.id !== projectIdToDelete);
      projects = updatedProjects;

      // 변경된 프로젝트 목록을 로컬 스토리지에 저장합니다.
      // 뭐 나중엔 로그인한 정보에 맞춰서 저장되도록 바꿔야함
      localStorage.setItem("my-projects", JSON.stringify(updatedProjects));
    }
  }

  function handleProjectCreate(event) {
    const { name, description } = event.detail;

    const newProjectId = `project_${Date.now()}`;
    const newProject = {
      id: newProjectId,
      name: name,
      description: description,
      lastModified: new Date().toISOString().split("T")[0]
    };

    const updatedProjects = [newProject, ...projects];
    projects = updatedProjects;
    localStorage.setItem("my-projects", JSON.stringify(updatedProjects));

    showCreateModal = false;
    goto(`/test/ui?project=${newProjectId}`);
  }

  function openProject(projectId) {
    goto(`/test/ui?project=${projectId}`);
  }
</script>

<div class="page-container">
  <!-- 상단 헤더 -->
  <header class="top-header">
    <div class="header-left">
      <div class="logo">
        <a href="/test/ui">
          <img src={logoImage} alt="로고" />
        </a>
        <span>ArkBlock</span>
      </div>
      <div class="user-info">
        <UserCircle size={20} color="white" />
        <span>로그인한@사용자명.com</span>
      </div>
    </div>
    <div class="header-center">
      <div class="search-bar">
        <Search size={18} />
        <input type="text" placeholder="프로젝트 명 검색" />
      </div>
    </div>
  </header>

  <div class="main-layout">
    <!-- 좌측 사이드바 -->
    <aside class="sidebar">
      <nav>
        <ul>
          <!-- 현재 링크들은 없는 경로니까 나중에 추가되면 경로만 바꿔서 쓰시오 -->
          <li>
            <a href="/test/ui/project" class="nav-item active">
              <Folder size={30} /><span>프로젝트</span></a
            >
          </li>

          <li>
            <a href="/test/ui/data" class="nav-item"> <Database size={30} /><span>데이터</span></a>
          </li>

          <li>
            <a href="/test/ui/status" class="nav-item">
              <LayoutDashboard size={30} /><span>현황</span></a
            >
          </li>

          <li>
            <a href="/test/ui/settings" class="nav-item">
              <Settings size={30} /><span>설정</span></a
            >
          </li>

          <li>
            <a href="/test/ui/community" class="nav-item">
              <MessageSquare size={30} /><span>커뮤니티</span></a
            >
          </li>
        </ul>
      </nav>
    </aside>

    <!-- 메인 컨텐츠 영역 -->
    <main class="content-area">
      <div class="content-header">
        <Folder size={18} />
        <h2>내 프로젝트</h2>
      </div>

      <div class="project-grid">
        <!-- 새 프로젝트 만들기 카드 -->
        <button class="project-card new-project-card" on:click={() => (showCreateModal = true)}>
          <div class="icon-wrapper">
            <FolderPlus size={80} />
          </div>
          <span>새 프로젝트 만들기</span>
        </button>

        <!-- 사용자가 생성한 프로젝트 목록 -->
        {#each projects as project (project.id)}
          <div class="project-card-wrapper">
            <button
              class="delete-project-btn"
              on:click={(e) => deleteProject(project.id, e)}
              title="프로젝트 삭제"
            >
              <X size={16} />
            </button>
            <button class="project-card" on:click={() => openProject(project.id)}>
              <div class="icon-wrapper">
                <Folder size={80} />
              </div>
              <span class="project-name">{project.name}</span>
            </button>
          </div>
        {/each}
      </div>
    </main>
  </div>
</div>

{#if showCreateModal}
  <NewProjectModal on:close={() => (showCreateModal = false)} on:create={handleProjectCreate} />
{/if}

<style>
  :root {
    --bg-light: #ffffff;
    --bg-sider: #f7f8fc;
    --header-bg: #2d3a5e;
    --text-primary: #333333;
    --text-secondary: #555555;
    --text-light: #ffffff;
    --border-color: #e0e0e0;
    --accent-color: #4a67b2;
    --font-family: "Pretendard", "Malgun Gothic", sans-serif;
  }

  .page-container {
    display: flex;
    flex-direction: column;
    height: 100vh;
    width: 100vw;
    background-color: var(--bg-light);
    font-family: var(--font-family);
    color: var(--text-primary);
  }

  .top-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 24px;
    height: 60px;
    background-color: var(--header-bg);
    color: var(--text-light);
    flex-shrink: 0;
  }

  .header-left {
    display: flex;
    align-items: center;
    gap: 20px;
  }

  /* 로고와 사용자 정보 */
  .logo {
    display: flex;
    align-items: center;
    gap: 15px;
    font-weight: 700;
    font-size: 25px;
    color: white;
  }

  /* 로고사이즈 */
  .logo img {
    height: 50px;
  }
  .user-info {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 14px;
    opacity: 1;
    color: white;
  }

  .header-center {
    flex-grow: 1;
    display: flex;
    justify-content: center;
  }
  .search-bar {
    display: flex;
    align-items: center;
    gap: 8px;
    background-color: rgba(255, 255, 255, 0.1);
    border-radius: 6px;
    padding: 6px 12px;
    width: 100%;
    max-width: 400px;
  }
  .search-bar input {
    background: none;
    border: none;
    color: white;
    width: 100%;
  }
  .search-bar input::placeholder {
    color: rgba(255, 255, 255, 0.6);
  }
  .search-bar input:focus {
    outline: none;
  }

  .main-layout {
    display: flex;
    flex-grow: 1;
    overflow: hidden;
  }

  .sidebar {
    width: 220px;
    background-color: var(--bg-sider);
    border-right: 1px solid var(--border-color);
    padding: 20px 0;
    flex-shrink: 0;
  }
  .sidebar nav ul {
    list-style: none;
    padding: 0;
    margin: 0;
  }
  .nav-item {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 24px;
    color: var(--text-secondary);
    text-decoration: none;
    font-size: 15px;
    border-left: 3px solid transparent;
    transition: all 0.2s;
  }
  .nav-item:hover {
    background-color: #eef0f6;
  }
  .nav-item.active {
    background-color: #e8eefc;
    border-left-color: var(--accent-color);
    color: var(--accent-color);
    font-weight: 600;
  }

  .content-area {
    flex-grow: 1;
    padding: 30px 40px;
    overflow-y: auto;
  }

  .content-header {
    display: flex;
    align-items: center;
    gap: 8px;
    padding-bottom: 20px;
    margin-bottom: 20px;
    border-bottom: 1px solid var(--border-color);
  }
  .content-header h2 {
    font-size: 20px;
    font-weight: 600;
    margin: 0;
  }

  .project-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
    gap: 24px;
  }

  .project-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    aspect-ratio: 1 / 1;
    border: 1px solid var(--border-color);
    border-radius: 8px;
    background-color: var(--bg-light);
    cursor: pointer;
    transition: all 0.2s;
    color: var(--text-secondary);
    font-size: 15px;
    text-align: center;
    width: 100%; /* Make button fill the wrapper */
    height: 100%; /* Make button fill the wrapper */
  }

  .project-card:hover {
    border-color: var(--accent-color);
    color: var(--accent-color);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
    transform: translateY(-4px);
  }

  .project-card .icon-wrapper {
    margin-bottom: 16px;
  }

  .new-project-card {
    border-style: dashed;
  }

  .project-name {
    font-weight: 500;
  }

  .project-card-wrapper {
    position: relative;
    aspect-ratio: 1 / 1;
  }

  .delete-project-btn {
    position: absolute;
    top: 8px;
    right: 8px;
    width: 28px;
    height: 28px;
    background-color: #f1f3f5;
    color: #868e96;
    border: 1px solid #dee2e6;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    z-index: 10;
    opacity: 0;
    transition: all 0.2s;
  }

  .project-card-wrapper:hover .delete-project-btn {
    opacity: 1;
  }

  .delete-project-btn:hover {
    background-color: #e74c3c;
    color: white;
    border-color: #c0392b;
  }
</style>
