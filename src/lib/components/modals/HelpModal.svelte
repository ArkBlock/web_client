<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import { X, ArrowLeft, ArrowRight } from "@lucide/svelte";
  import dragndrop111Gif from "$lib/assets/images/gif/dragndrop111.gif";
  import help2222Gif from "$lib/assets/images/gif/help2222.gif";
  import toolbarcontrol1Gif from "$lib/assets/images/gif/toolbarcontrol1.gif";
  import projectControl150Gif from "$lib/assets/images/gif/projectControl150.gif"; // 추가
  import delete1Gif from "$lib/assets/images/gif/delete1.gif";
  import extraFnGif from "$lib/assets/images/gif/extraFn.gif";
  import { afterUpdate, onDestroy } from "svelte";

  /**
   * @typedef {object} Page
   * @property {string} title
   * @property {string} content
   * @property {string} [image]
   */

  /** @type {boolean} */
  export let open = false;

  const dispatch = createEventDispatcher();

  /** @type {Page[]} */
  const helpPages = [
    {
      title: "1. 프로그램 사용하기",
      content:
        "좌측 사이드바에서 원하는 레이어를 드래그 앤 드롭하여 추가 후 연결선을 사용하여 각각의 블록을 연결 할 수 있습니다. 모든 모델은 '데이터셋' 블록으로 시작해야 합니다. 블록의 자세한 설명은 블록의 '?' 버튼을 사용해 확인 할 수 있습니다."
    },
    {
      title: "2. 블록 설정과 학습/최적화",
      content:
        "배치한 블럭의 세부설정을 이용해 더 정확한 모델을 구성 후 학습하기 버튼을 눌러 모델을 테스트 할 수 있습니다. AI에 익숙하지 않은 사용자는 최적화 기능을 이용해 알맞은 값 들을 자동으로 설정 할 수 있습니다."
    },
    {
      title: "3. 툴바 사용법",
      content:
        "상단 툴바에선 도움말, 전체삭제, 저장, 코드보기, 학습로그, 블럭정렬 기능을 사용 할 수 있습니다. 일부 기능은 로그인 후 사용 가능합니다."
    },
    {
      title: "4. 프로젝트 생성/설정",
      content:
        "프로젝트 페이지에선 새 프로젝트를 만들고 삭제, 전체삭제, 복사, 이름 변경 등 으로 프로젝트를 효율적으로 관리 할 수 있습니다."
    },
    {
      title: "5. 기타 기능",
      content:
        "마우스의 휠 버튼으로 화면 배율 조정, Ctrl+c,Ctrl+v 등 과 같은 단축키로 블록들을 제어 할 수 있습니다."
    }
  ];

  /** @type {number} */
  let currentPageIndex = 0;

  function nextPage() {
    if (currentPageIndex < helpPages.length - 1) {
      currentPageIndex++;
    }
  }

  function prevPage() {
    if (currentPageIndex > 0) {
      currentPageIndex--;
    }
  }

  function handleClose() {
    dispatch("close");
  }

  // 4번째 페이지(학습 시작하기)용 GIF 배열
  const page4Gifs = [
    { src: projectControl150Gif, alt: "프로젝트 컨트롤 도움말 GIF" },
    { src: delete1Gif, alt: "삭제 도움말 GIF" }
  ];
  let currentGifIndex = 0;
  let autoPlayInterval: ReturnType<typeof setInterval> | null = null;
  let prevPageIndex = -1;

  function startAutoPlay() {
    stopAutoPlay();
    autoPlayInterval = setInterval(() => {
      currentGifIndex = (currentGifIndex + 1) % page4Gifs.length;
    }, 9000);
  }

  function stopAutoPlay() {
    if (autoPlayInterval) {
      clearInterval(autoPlayInterval);
      autoPlayInterval = null;
    }
  }

  // 페이지가 바뀔 때만 자동재생을 제어
  afterUpdate(() => {
    if (currentPageIndex === 3 && prevPageIndex !== 3) {
      startAutoPlay();
    } else if (currentPageIndex !== 3 && prevPageIndex === 3) {
      stopAutoPlay();
      currentGifIndex = 0;
    }
    prevPageIndex = currentPageIndex;
  });

  onDestroy(() => {
    stopAutoPlay();
  });
</script>

{#if open}
  <div class="modal-backdrop" role="presentation" on:click={handleClose}>
    <div class="modal-content bg-muted" role="presentation" on:click|stopPropagation>
      <div class="modal-header">
        <h2>도움말</h2>
        <button class="close-button" on:click={handleClose}><X /></button>
      </div>
      <div class="modal-body">
        <div class="help-content">
          <h3>{helpPages[currentPageIndex].title}</h3>
          {#if currentPageIndex === 0}
            <img
              src={dragndrop111Gif}
              alt="도움말 예시 GIF"
              style="max-width: 100%; width: 100%; max-height: 420px; margin-bottom: 16px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.08); object-fit: contain; height: auto;"
            />
          {/if}
          {#if currentPageIndex === 1}
            <img
              src={help2222Gif}
              alt="블록 연결 도움말 GIF"
              style="max-width: 100%; width: 100%; max-height: 420px; margin-bottom: 16px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.08); object-fit: contain; height: auto;"
            />
          {/if}
          {#if currentPageIndex === 2}
            <img
              src={toolbarcontrol1Gif}
              alt="블록 이동 및 선택 도움말 GIF"
              style="max-width: 100%; width: 100%; max-height: 420px; margin-bottom: 16px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.08); object-fit: contain; height: auto;"
            />
          {/if}
          {#if currentPageIndex === 3}
            <img
              src={page4Gifs[currentGifIndex].src}
              alt={page4Gifs[currentGifIndex].alt}
              style="max-width: 100%; width: 100%; max-height: 420px; margin-bottom: 16px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.08); object-fit: contain; height: auto;"
            />
          {/if}
          {#if currentPageIndex === 4}
            <img
              src={extraFnGif}
              alt="기타 기능 도움말 GIF"
              style="max-width: 100%; width: 100%; max-height: 420px; margin-bottom: 16px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.08); object-fit: contain; height: auto;"
            />
          {/if}
          <p>{helpPages[currentPageIndex].content}</p>
        </div>
      </div>
      <div class="modal-footer">
        <span class="page-indicator">{currentPageIndex + 1} / {helpPages.length}</span>
        <div class="navigation-buttons">
          <button class="nav-button" on:click={prevPage} disabled={currentPageIndex === 0}>
            <ArrowLeft size={20} />
            이전
          </button>
          <button
            class="nav-button"
            on:click={nextPage}
            disabled={currentPageIndex === helpPages.length - 1}
          >
            다음
            <ArrowRight size={20} />
          </button>
        </div>
      </div>
    </div>
  </div>
{/if}

<style>
  .modal-backdrop {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    background-color: rgba(0, 0, 0, 0.4);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 3000;
  }

  .modal-content {
    width: 100%;
    max-width: 800px;
    border-radius: 13px;
    box-shadow: 0 5px 20px rgba(0, 0, 0, 0.2);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border: 2px solid #2f80ed20; /* 연한 파란 테두리 */
  }

  .modal-header {
    padding: 24px 32px;
    border-bottom: 1px solid var(--border);
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .modal-header h2 {
    margin: 0;
    font-size: 1.8rem;
    color: var(--primary);
    font-weight: 700;
  }

  .close-button {
    background: none;
    border: none;
    cursor: pointer;
    padding: 4px;
    line-height: 1;
    color: var(--primary);
  }

  .modal-body {
    padding: 24px;
    min-height: 200px;
    display: flex;
    align-items: center;
  }

  .help-content {
    width: 100%;
  }

  .help-content h3 {
    margin-top: 0;
    margin-bottom: 20px;
    font-size: 2rem;
    font-weight: 600;
  }

  .help-content p {
    line-height: 1.8;
    font-size: 1.4rem;
  }

  .modal-footer {
    padding: 20px 32px;
    border-top: 1px solid var(--border);
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .page-indicator {
    font-size: 1rem;
    color: #2f80ed;
    font-weight: 500;
  }

  .navigation-buttons {
    display: flex;
    gap: 10px;
  }

  .nav-button {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 10px 20px;
    border: 1px solid var(--primary);
    border-radius: 6px;
    cursor: pointer;
    transition:
      background-color 0.2s,
      color 0.2s;
    font-size: 1rem;
    color: var(--primary);
    font-weight: 600;
  }

  .nav-button:hover:not(:disabled) {
    background-color: var(--primary);
    color: white;
  }

  .nav-button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
</style>
