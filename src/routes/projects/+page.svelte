<script lang="ts">
  //@ts-nocheck
  import {
    FolderPlus,
    Database,
    Settings,
    MessageSquare,
    Folder,
    X,
    Info,
    LucideTrash2,
    Copy,
    Check
  } from "@lucide/svelte";
  import NEWProjectModal from "$lib/components/modals/NEWProjectModal.svelte";
  import Header from "$lib/components/canvas/Header.svelte";
  import { goto, invalidate } from "$app/navigation";
  import ProjectInfoModal from "$lib/components/modals/ProjectInfoModal.svelte";
  import {
    convertToServerFormat,
    restoreBlocksFromServer,
    restoreConnectionsFromServer
  } from "$lib/utils/projectFormat.js";
  import ConfirmationModal from "$lib/components/modals/ConfirmationModal.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import {
    createProject,
    deleteProject,
    deleteAllProjects,
    updateProject,
    getProject
  } from "$lib/api/project.js";
  import { flip } from "svelte/animate";
  import Toast from "$lib/components/canvas/Toast.svelte";
  import SEO from "$lib/components/layout/SEO.svelte";

  // 새 프로젝트 생성 모달 표시 여부
  let showCreateModal = $state(false);
  // 프로젝트 정보 모달 표시 여부
  let infoModalOpen = $state(false);
  // 정보 모달에 표시할 프로젝트 정보
  let infoProject = $state(null);
  // 전체 삭제 확인 모달 표시 여부
  let showConfirmDeleteModal = $state(false);
  // 단일 프로젝트 삭제 모달 상태
  let projectToDelete = $state(null);
  let isDeleting = $state(false);

  // 복사 상태 관리
  let copiedProjectId = $state(null);
  let copyTimeout = $state(null);
  let clipboardData = $state(null);

  let toastMessage = $state("");
  let toastShow = $state(false);
  let toastType = $state("error");

  // 호버 상태 관리
  let hoveredProject = $state(null);

  // 서버에서 받아온 데이터 (로그인 정보 등)
  let { data } = $props();
  let projects = $derived(data.projects);

  // 새 프로젝트 생성 이벤트 핸들러
  // 사용자가 새 프로젝트를 만들 때 호출된다
  async function handleProjectCreate(event) {
    const { name, description } = event.detail;

    // 새 프로젝트의 기본 블록, 연결, 캔버스 상태, 학습 설정값을 준비한다
    const blocks = [];
    const connections = [];
    const canvas = { x: 0, y: 0, zoom: 1 };
    const compile = {
      optimizer: {
        type: "adam",
        learning_rate: 0.001
      },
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
      if (created) {
        // 생성된 프로젝트로 이동
        goto(`/editor?project=${created}`);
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
    goto(`/editor?project=${projectId}`);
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

        invalidate("app:projectList");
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

      invalidate("app:projectList");

      // 에디터 페이지에서 프로젝트 정보가 수정된 경우 캐시 무효화
      if (window.location.pathname.includes("/editor")) {
        invalidateAll();
      }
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
  async function confirmDeleteAllProjects() {
    showConfirmDeleteModal = false;
    try {
      const success = await deleteAllProjects();
      if (success) {
        invalidate("app:projectList");
      } else {
        alert("프로젝트 전체 삭제 중 오류가 발생했습니다. 다시 시도해주세요.");
      }
    } catch (error) {
      console.error("프로젝트 전체 삭제 오류:", error);
      alert("프로젝트 전체 삭제 중 오류가 발생했습니다. 다시 시도해주세요.");
    }
  }

  // 모달에서 '아니오'를 누르면 모달 닫기
  function cancelDeleteAllProjects() {
    showConfirmDeleteModal = false;
  }

  // 프로젝트 복사 기능
  async function copyProject(project, event) {
    event.stopPropagation(); // 카드 클릭 이벤트가 중첩되지 않도록 막음

    try {
      // 서버에서 전체 프로젝트 데이터 가져오기
      const fullProjectData = await getProject(project.id);

      if (!fullProjectData) {
        throw new Error("프로젝트 데이터를 가져올 수 없습니다.");
      }

      // 서버 데이터를 프론트엔드 형식으로 변환
      const blocks = restoreBlocksFromServer(fullProjectData.data || {});
      const connections = restoreConnectionsFromServer(fullProjectData.data || {});
      const canvas = {
        x: fullProjectData.data?.metadata?.camera?.pos?.[0] || 0,
        y: fullProjectData.data?.metadata?.camera?.pos?.[1] || 0,
        zoom: fullProjectData.data?.metadata?.camera?.zoom || 1
      };
      const compile = fullProjectData.data?.compile || {
        optimizer: {
          type: "adam",
          learning_rate: 0.001
        },
        loss: "sparse_categorical_crossentropy",
        metrics: ["accuracy"]
      };
      const fit = fullProjectData.data?.fit || {
        epochs: 10,
        batch_size: 128
      };

      // 복사용 프로젝트 데이터 준비 (프론트엔드 형식)
      const projectInfo = {
        id: project.id,
        name: project.name,
        description: project.description,
        created_at: fullProjectData.created_at || project.created_at,
        updated_at: fullProjectData.updated_at || project.updated_at,
        data: {
          blocks,
          connections,
          canvas,
          compile,
          fit
        }
      };

      const projectData = JSON.stringify(projectInfo, null, 2);

      // 클립보드 API 사용 시도
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(projectData);
      } else {
        // 대체 방법: 임시 텍스트 영역 사용
        const textArea = document.createElement("textarea");
        textArea.value = projectData;
        textArea.style.position = "fixed";
        textArea.style.left = "-999999px";
        textArea.style.top = "-999999px";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();

        try {
          document.execCommand("copy");
        } catch (err) {
          console.error("클립보드 복사 실패:", err);
          throw new Error("클립보드에 접근할 수 없습니다. 브라우저 설정을 확인해주세요.");
        } finally {
          document.body.removeChild(textArea);
        }
      }

      // 복사 성공 상태 표시
      copiedProjectId = project.id;

      // 3초 후 복사 상태 초기화
      if (copyTimeout) {
        clearTimeout(copyTimeout);
      }
      copyTimeout = setTimeout(() => {
        copiedProjectId = null;
      }, 3000);

      // 클립보드 데이터 저장
      clipboardData = projectData;

      // 토스트 메시지 표시
      toastMessage = "프로젝트 정보가 클립보드에 복사되었습니다.";
      toastType = "success";
      toastShow = true;
    } catch (error) {
      console.error("프로젝트 복사 오류:", error);
      toastMessage = `프로젝트 복사에 실패했습니다: ${error.message}`;
      toastType = "error";
      toastShow = true;
    }
  }

  // 클립보드에서 프로젝트 붙여넣기 기능
  async function pasteProject() {
    try {
      // 인증 상태 확인
      if (!data?.authUser) {
        toastMessage = "로그인이 필요합니다. 다시 로그인해주세요.";
        toastType = "error";
        toastShow = true;
        return;
      }

      // 클립보드에서 데이터 읽기
      let clipboardText = "";

      if (navigator.clipboard && navigator.clipboard.readText) {
        clipboardText = await navigator.clipboard.readText();
      } else {
        // 대체 방법: 저장된 클립보드 데이터 사용
        if (clipboardData) {
          clipboardText = clipboardData;
        } else {
          throw new Error("클립보드에 접근할 수 없습니다. 먼저 프로젝트를 복사해주세요.");
        }
      }

      // JSON 파싱 시도
      let projectData;
      try {
        projectData = JSON.parse(clipboardText);
      } catch {
        // 저장된 클립보드 데이터 사용
        if (clipboardData) {
          try {
            projectData = JSON.parse(clipboardData);
          } catch {
            throw new Error("유효한 프로젝트 데이터가 아닙니다.");
          }
        } else {
          throw new Error("클립보드에 프로젝트 데이터가 없습니다.");
        }
      }

      // 필수 필드 확인
      if (!projectData.name) {
        throw new Error("프로젝트 이름이 필요합니다.");
      }

      // 복사된 프로젝트 데이터에서 정보 추출
      const blocks = projectData.data?.blocks || [];
      const connections = projectData.data?.connections || [];
      const canvas = projectData.data?.canvas || { x: 0, y: 0, zoom: 1 };
      const compile = projectData.data?.compile || {
        optimizer: {
          type: "adam",
          learning_rate: 0.001
        },
        loss: "sparse_categorical_crossentropy",
        metrics: ["accuracy"]
      };
      const fit = projectData.data?.fit || {
        epochs: 10,
        batch_size: 128
      };

      // 서버 형식으로 변환
      const newProjectData = convertToServerFormat(
        blocks,
        connections,
        canvas,
        `${projectData.name} (복사본)`,
        projectData.description || "",
        compile,
        fit
      );

      // 서버에 새 프로젝트 생성 요청
      try {
        const created = await createProject(newProjectData);
        if (created) {
          // 생성된 프로젝트로 이동
          goto(`/editor?project=${created}`);
          // 클립보드 데이터 초기화
          clipboardData = null;
        } else {
          throw new Error("프로젝트 생성에 실패했습니다.");
        }
      } catch (createError) {
        console.error("프로젝트 생성 중 오류:", createError);

        // 인증 에러인 경우 사용자에게 안내
        if (createError.message.includes("401") || createError.message.includes("Unauthorized")) {
          toastMessage = "인증에 실패했습니다. 페이지를 새로고침하거나 다시 로그인해주세요.";
          toastType = "error";
          toastShow = true;
          return;
        }

        throw createError;
      }
    } catch (error) {
      console.error("프로젝트 붙여넣기 오류:", error);

      // 인증 에러인 경우 특별한 메시지 표시
      if (error.message.includes("401") || error.message.includes("Unauthorized")) {
        toastMessage = "인증에 실패했습니다. 로그인 상태를 확인해주세요.";
      } else {
        toastMessage = error.message || "프로젝트 붙여넣기에 실패했습니다.";
      }
      toastType = "error";
      toastShow = true;
    }
  }
</script>

<SEO title="내 프로젝트" description="편집할 프로젝트를 선택해 주세요." />

<div class="page-container bg-muted">
  <!-- 상단 헤더 -->
  <Header userEmail={data?.authUser?.email} userName={data?.authUser?.username} />

  <div class="main-layout">
    <!-- 좌측 사이드바 -->
    <aside class="sidebar bg-sidebar border-border border-r-2">
      <nav>
        <ul>
          <li>
            <a href="/projects" class="nav-item active">
              <Folder size={30} /><span>프로젝트</span>
            </a>
          </li>
          <li>
            <a href="/projects" class="nav-item">
              <Database size={30} /><span>데이터</span>
            </a>
          </li>
          <li>
            <a href="/projects" class="nav-item">
              <Settings size={30} /><span>설정</span>
            </a>
          </li>
          <li>
            <a href="/projects" class="nav-item">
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
        <h2>
          {hoveredProject && hoveredProject.description
            ? `${hoveredProject.name} : ${hoveredProject.description}`
            : "내 프로젝트"}
        </h2>
        <div class="header-actions">
          <Button
            variant="outline"
            class="mr-2 shadow-lg/10 hover:scale-105"
            onclick={pasteProject}
            disabled={!clipboardData}
          >
            <Copy size={16} />
            붙여넣기
          </Button>
          <Button
            variant="destructive"
            class="shadow-lg/10 hover:scale-115 hover:bg-red-600 hover:text-white hover:brightness-105"
            onclick={handleDeleteAllProjects}
          >
            <LucideTrash2 />
            프로젝트 전체 삭제
          </Button>
        </div>
      </div>

      <div class="project-grid">
        <!-- 새 프로젝트 만들기 카드 -->
        <div
          class="project-card new-project-card"
          role="presentation"
          onclick={() => (showCreateModal = true)}
        >
          <div class="icon-wrapper">
            <FolderPlus size={80} />
          </div>
          <span>새 프로젝트 만들기</span>
        </div>

        <!-- 서버에서 불러온 프로젝트 목록 -->
        {#each projects as project (project.id)}
          <div class="project-card-wrapper" animate:flip={{ duration: 800 }}>
            <button
              class="delete-project-btn"
              onclick={(e) => handleDeleteProject(project.id, e)}
              onmouseenter={() => (hoveredProject = project)}
              onmouseleave={() => (hoveredProject = null)}
              title="프로젝트 삭제"
            >
              <X size={16} />
            </button>
            <button
              class="copy-project-btn"
              onclick={(e) => copyProject(project, e)}
              onmouseenter={() => (hoveredProject = project)}
              onmouseleave={() => (hoveredProject = null)}
              title="프로젝트 복사"
            >
              {#if copiedProjectId === project.id}
                <Check size={16} />
              {:else}
                <Copy size={16} />
              {/if}
            </button>
            <div
              class="project-card"
              role="presentation"
              onclick={() => openProject(project.id)}
              onmouseenter={() => (hoveredProject = project)}
              onmouseleave={() => (hoveredProject = null)}
            >
              <div class="icon-wrapper">
                <Folder size={80} />
              </div>
              <span class="project-name">{project.name}</span>
              <button
                class="info-btn"
                title="프로젝트 정보"
                onclick={(e) => {
                  e.stopPropagation();
                  infoProject = project;
                  infoModalOpen = true;
                }}
                onmouseenter={() => (hoveredProject = project)}
                onmouseleave={() => (hoveredProject = null)}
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
  <NEWProjectModal
    on:close={() => (showCreateModal = false)}
    on:create={handleProjectCreate}
    on:error={(e) => {
      toastMessage = e.detail.message;
      toastType = "error";
      toastShow = true;
    }}
  />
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

<Toast
  message={toastMessage}
  type={toastType}
  show={toastShow}
  on:close={() => (toastShow = false)}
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
    transition: all 0.3s ease;
    min-height: 24px;
    display: flex;
    align-items: center;
  }
  .header-actions {
    display: flex;
    align-items: center;
    margin-left: auto;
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
  .copy-project-btn {
    position: absolute;
    top: 8px;
    right: 44px;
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
  .project-card-wrapper:hover .copy-project-btn {
    opacity: 1;
  }
  .copy-project-btn:hover {
    background-color: #27ae60;
    color: white;
    border-color: #229954;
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
