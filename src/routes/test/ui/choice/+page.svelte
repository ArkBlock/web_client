<script>
  //@ts-nocheck
  import { onMount } from "svelte";
  import {
    FolderPlus,
    Database,
    LayoutDashboard,
    Settings,
    MessageSquare,
    Folder,
    X,
    Info
  } from "@lucide/svelte";
  import NewProjectModal from "$lib/components/NEWProjectModal.svelte";
  import Header from "$lib/components/Header.svelte";
  import {
    projectList,
    fetchProjectList,
    createProject,
    deleteProject,
    updateProject,
    deleteAllProjects
  } from "$lib/stores/projectStore.js";
  import { goto } from "$app/navigation";
  import ProjectInfoModal from "$lib/components/ProjectInfoModal.svelte";
  import { convertToServerFormat } from "$lib/utils/projectFormat.js";
  import ConfirmationModal from "$lib/components/ConfirmationModal.svelte";

  let showCreateModal = false;
  let infoModalOpen = false;
  let infoProject = null;
  let showConfirmDeleteModal = false;

  // SvelteKit의 load 함수에서 내려주는 data 사용 (메인페이지와 동일하게)
  export let data;

  // 서버에서 프로젝트 목록 불러오기
  onMount(() => {
    fetchProjectList();
  });

  // 새 프로젝트 생성
  async function handleProjectCreate(event) {
    const { name, description } = event.detail;

    // 빈 프로젝트용 기본값
    const blocks = [];
    const connections = [];
    const canvas = { x: 0, y: 0, zoom: 1 };
    const compile = {
      optimizer: "adam",
      loss: "sparse_categorical_crossentropy",
      metrics: ["accuracy"]
    };
    const fit = {
      epochs: 10,
      batch_size: 128
    };
    const projectData = convertToServerFormat(
      blocks,
      connections,
      canvas,
      name,
      description,
      compile,
      fit
    );

    try {
      const created = await createProject(projectData);
      showCreateModal = false;
      if (created && created.id) {
        goto(`/test/ui?project=${created.id}`);
      } else {
        alert("프로젝트 생성에 실패했습니다. 다시 시도해주세요.");
      }
    } catch (error) {
      console.error("프로젝트 생성 오류:", error);
      alert("프로젝트 생성 중 오류가 발생했습니다. 다시 시도해주세요.");
    }
  }

  // 프로젝트 열기
  function openProject(projectId) {
    goto(`/test/ui?project=${projectId}`);
  }

  // 프로젝트 삭제
  async function handleDeleteProject(projectId, event) {
    event.stopPropagation();
    if (confirm("프로젝트가 완전히 삭제됩니다. 정말 삭제하시겠습니까?")) {
      await deleteProject(projectId);
      // 삭제 후 목록 자동 갱신됨
    }
  }

  // 프로젝트 정보 수정
  async function handleProjectUpdate(event) {
    const { name, description } = event.detail;

    try {
      await updateProject(infoProject.id, { name, description });
      infoModalOpen = false;
      infoProject = null;
    } catch (error) {
      console.error("프로젝트 수정 오류:", error);
      alert("프로젝트 수정 중 오류가 발생했습니다. 다시 시도해주세요.");
    }
  }

  // 프로젝트 전체 삭제
  function handleDeleteAllProjects() {
    showConfirmDeleteModal = true;
  }
  function confirmDeleteAllProjects() {
    showConfirmDeleteModal = false;
    deleteAllProjects().then(() => {
      window.location.reload();
    });
  }
  function cancelDeleteAllProjects() {
    showConfirmDeleteModal = false;
  }
</script>

<div class="page-container">
  <!-- 상단 헤더 -->
  <Header userEmail={data?.authUser?.email} userName={data?.authUser?.username} />

  <div class="main-layout">
    <!-- 좌측 사이드바 -->
    <aside class="sidebar">
      <nav>
        <ul>
          <li>
            <a href="/test/ui/project" class="nav-item active">
              <Folder size={30} /><span>프로젝트</span>
            </a>
          </li>
          <li>
            <a href="/test/ui/data" class="nav-item">
              <Database size={30} /><span>데이터</span>
            </a>
          </li>
          <li>
            <a href="/test/ui/status" class="nav-item">
              <LayoutDashboard size={30} /><span>현황</span>
            </a>
          </li>
          <li>
            <a href="/test/ui/settings" class="nav-item">
              <Settings size={30} /><span>설정</span>
            </a>
          </li>
          <li>
            <a href="/test/ui/community" class="nav-item">
              <MessageSquare size={30} /><span>커뮤니티</span>
            </a>
          </li>
        </ul>
      </nav>
    </aside>

    <!-- 메인 컨텐츠 영역 -->
    <main class="content-area">
      <div class="content-header">
        <Folder size={18} />
        <h2>내 프로젝트</h2>
        <button type="button" class="delete-all-btn" on:click={handleDeleteAllProjects}
          >프로젝트 전체삭제</button
        >
      </div>

      <div class="project-grid">
        <!-- 새 프로젝트 만들기 카드 -->
        <div
          class="project-card new-project-card"
          role="presentation"
          on:click={() => (showCreateModal = true)}
        >
          <div class="icon-wrapper">
            <FolderPlus size={80} />
          </div>
          <span>새 프로젝트 만들기</span>
        </div>

        <!-- 서버에서 불러온 프로젝트 목록 -->
        {#each $projectList as project (project.id)}
          <div class="project-card-wrapper">
            <button
              class="delete-project-btn"
              on:click={(e) => handleDeleteProject(project.id, e)}
              title="프로젝트 삭제"
            >
              <X size={16} />
            </button>
            <div class="project-card" role="presentation" on:click={() => openProject(project.id)}>
              <div class="icon-wrapper">
                <Folder size={80} />
              </div>
              <span class="project-name">{project.data?.metadata?.name || project.name}</span>
              <button
                class="info-btn"
                title="프로젝트 정보"
                on:click|stopPropagation={() => {
                  infoProject = project;
                  infoModalOpen = true;
                }}
              >
                <Info size={20} />
              </button>
            </div>
          </div>
        {/each}
      </div>
    </main>
  </div>
</div>

{#if showCreateModal}
  <NewProjectModal on:close={() => (showCreateModal = false)} on:create={handleProjectCreate} />
{/if}

{#if infoModalOpen}
  <ProjectInfoModal
    project={infoProject}
    on:cancel={() => {
      infoModalOpen = false;
      infoProject = null;
    }}
    on:save={handleProjectUpdate}
  />
{/if}

{#if showConfirmDeleteModal}
  <ConfirmationModal
    title="모든 프로젝트를 삭제하시겠습니까?"
    message="모든 프로젝트가 영구적으로 삭제됩니다."
    on:confirm={confirmDeleteAllProjects}
    on:cancel={cancelDeleteAllProjects}
  />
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
  .main-layout {
    display: flex;
    flex-grow: 1;
    overflow: visible;
    margin-top: 60px; /* Header 높이만큼 여백 추가 */
  }
  .sidebar {
    width: 220px;
    background-color: var(--bg-sider);
    border-right: 1px solid var(--border-color);
    padding: 20px 0;
    flex-shrink: 0;
    height: calc(100vh - 60px); /* Header 높이를 제외한 높이 */
    overflow-y: auto;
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
    width: 100%;
    height: 100%;
    position: relative;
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
  .info-btn {
    position: absolute;
    left: 10px;
    bottom: 10px;
    background: none;
    border: none;
    cursor: pointer;
    padding: 0;
    color: var(--accent-color, #4a67b2);
    z-index: 5;
    opacity: 0.85;
    transition: opacity 0.2s;
  }
  .info-btn:hover {
    opacity: 1;
  }
  .delete-all-btn {
    margin-left: auto;
    background: #e74c3c;
    color: #fff;
    border: none;
    border-radius: 16px;
    padding: 6px 18px;
    font-size: 15px;
    font-weight: 500;
    cursor: pointer;
    transition: background 0.18s;
  }
  .delete-all-btn:hover {
    background: #c0392b;
  }
</style>
