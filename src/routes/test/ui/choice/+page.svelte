<script lang="ts">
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
    Info,
    LucideTrash2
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
  import { Button } from "$lib/components/ui/button/index.js";

  // 새 프로젝트 생성 모달 표시 여부
  let showCreateModal = false;
  // 프로젝트 정보 모달 표시 여부
  let infoModalOpen = false;
  // 정보 모달에 표시할 프로젝트 정보
  let infoProject = null;
  // 전체 삭제 확인 모달 표시 여부
  let showConfirmDeleteModal = false;
  // 단일 프로젝트 삭제 모달 상태
  let projectToDelete = null;
  let isDeleting = false;

  // 서버에서 받아온 데이터 (로그인 정보 등)
  export let data;

  // 페이지가 처음 로드될 때 프로젝트 목록을 서버에서 불러온다
  onMount(() => {
    fetchProjectList();
  });

  // 새 프로젝트 생성 이벤트 핸들러
  // 사용자가 새 프로젝트를 만들 때 호출된다
  async function handleProjectCreate(event) {
    const { name, description } = event.detail;

    // 새 프로젝트의 기본 블록, 연결, 캔버스 상태, 학습 설정값을 준비한다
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
    // 서버에 저장할 프로젝트 데이터 포맷으로 변환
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
      // 서버에 새 프로젝트 생성 요청
      const created = await createProject(projectData);
      showCreateModal = false;
      if (created && created.id) {
        // 생성된 프로젝트로 이동
        goto(`/test/ui?project=${created.id}`);
      } else {
        alert("프로젝트 생성에 실패했습니다. 다시 시도해주세요.");
      }
    } catch (error) {
      console.error("프로젝트 생성 오류:", error);
      alert("프로젝트 생성 중 오류가 발생했습니다. 다시 시도해주세요.");
    }
  }

  // 프로젝트 열기 (카드 클릭 시 해당 프로젝트로 이동)
  function openProject(projectId) {
    goto(`/test/ui?project=${projectId}`);
  }

  // 개별 프로젝트 삭제 핸들러
  // 삭제 버튼 클릭 시 확인 후 삭제
  function handleDeleteProject(projectId, event) {
    event.stopPropagation(); // 카드 클릭 이벤트가 중첩되지 않도록 막음
    projectToDelete = projectId;
  }
  // 단일 프로젝트 삭제 모달에서 '예' 클릭 시
  async function confirmDeleteProject() {
    if (projectToDelete) {
      isDeleting = true;
      try {
        await deleteProject(projectToDelete);
      } finally {
        isDeleting = false;
        projectToDelete = null;
      }
    }
  }
  // 단일 프로젝트 삭제 모달에서 '아니오' 클릭 시
  function cancelDeleteProject() {
    isDeleting = false;
    projectToDelete = null;
  }

  // 프로젝트 정보 수정 핸들러
  // 정보 모달에서 이름/설명을 수정하면 서버에 반영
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

  // 전체 프로젝트 삭제 버튼 클릭 시 모달을 띄움
  function handleDeleteAllProjects() {
    showConfirmDeleteModal = true;
  }
  // 모달에서 '예'를 누르면 전체 삭제 실행
  function confirmDeleteAllProjects() {
    showConfirmDeleteModal = false;
    deleteAllProjects().then(() => {
      window.location.reload();
    });
  }
  // 모달에서 '아니오'를 누르면 모달 닫기
  function cancelDeleteAllProjects() {
    showConfirmDeleteModal = false;
  }
</script>

<div class="page-container bg-muted">
  <!-- 상단 헤더 -->
  <Header userEmail={data?.authUser?.email} userName={data?.authUser?.username} />

  <div class="main-layout">
    <!-- 좌측 사이드바 -->
    <aside class="sidebar bg-sidebar border-border border-r-2">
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
        <Button variant="destructive" class="ml-auto" onclick={handleDeleteAllProjects}>
          <LucideTrash2 />
          프로젝트 전체 삭제
        </Button>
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

<ConfirmationModal
  title="모든 프로젝트를 삭제하시겠습니까?"
  message="모든 프로젝트가 영구적으로 삭제됩니다."
  open={showConfirmDeleteModal}
  on:confirm={confirmDeleteAllProjects}
  on:cancel={cancelDeleteAllProjects}
/>

<ConfirmationModal
  title="정말 삭제하시겠습니까?"
  message="이 프로젝트가 영구적으로 삭제됩니다."
  open={!!projectToDelete}
  on:confirm={confirmDeleteProject}
  on:cancel={cancelDeleteProject}
  isProcessing={isDeleting}
/>

<style>
  .page-container {
    display: flex;
    flex-direction: column;
    height: 100vh;
    width: 100vw;
  }
  .main-layout {
    display: flex;
    flex-grow: 1;
    overflow: visible;
    margin-top: 60px; /* Header 높이만큼 여백 추가 */
  }
  .sidebar {
    width: 220px;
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
    text-decoration: none;
    font-size: 15px;
    border-left: 3px solid transparent;
    transition: all 0.2s;
  }

  .nav-item.active {
    background-color: var(--primary);
    color: white;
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
    border-bottom: 1px solid var(--border);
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
    border: 2px solid var(--border);
    border-radius: 8px;
    background-color: var(--accent);
    cursor: pointer;
    transition: all 0.2s;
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
    color: var(--muted-foreground);
    border: 1px solid var(--muted-foreground);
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
</style>
