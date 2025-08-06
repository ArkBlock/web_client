<script>
  import { createEventDispatcher } from "svelte";
  import { X, ArrowLeft, ArrowRight } from "@lucide/svelte";
  import dragndrop111Gif from "$lib/assets/images/gif/dragndrop111.gif";
  import help2222Gif from "$lib/assets/images/gif/help2222.gif";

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
        "좌측 사이드바에서 원하는 레이어를 드래그 앤 드롭하여 추가할 수 있습니다. 모든 모델은 '데이터셋' 블록으로 시작해야 합니다. 블록의 자세한 활용법은 블록의 '?' 버튼을 사용해 확인 할 수 있습니다."
    },
    {
      title: "2. 블록 연결하기",
      content:
        "블록의 하단에 있는 연결점을 클릭하여 드래그한 후, 다른 블록의 상단 연결점에 놓으면 두 블록이 연결됩니다. 이를 통해 모델의 흐름을 구성합니다."
    },
    {
      title: "3. 블록 이동 및 선택",
      content:
        "블록을 클릭하고 드래그하여 위치를 옮길 수 있습니다. 마우스 오른쪽 버튼을 누른 채 드래그하면 여러 블록을 한 번에 선택할 수 있습니다. 선택된 블록들은 함께 이동시킬 수 있습니다."
    },
    {
      title: "4. 학습 시작하기",
      content:
        "모델 구성이 완료되면, 우측 하단의 '학습하기' 버튼을 눌러 학습을 시작합니다. 학습이 시작되면 결과 모달이 나타나 그래프와 상세 결과를 실시간으로 보여줍니다."
    },
    {
      title: "5. 기타 기능",
      content:
        "상단바의 아이콘들을 사용하여 캔버스를 초기화하거나, 생성된 파이썬 코드를 확인할 수 있습니다. 캔버스 확대/축소는 우측 하단의 컨트롤러 또는 마우스 휠로 가능합니다."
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
