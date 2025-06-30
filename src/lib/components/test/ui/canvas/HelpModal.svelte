<script>
  import { createEventDispatcher } from "svelte";
  import { X, ArrowLeft, ArrowRight } from "@lucide/svelte";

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
      title: "1. 블록 추가하기",
      content:
        "좌측 사이드바에서 원하는 레이어나 파라미터 블록을 캔버스 위로 드래그 앤 드롭하여 추가할 수 있습니다. 모든 모델은 'Input' 블록으로 시작해야 합니다."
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
  <div class="modal-backdrop" on:click={handleClose}>
    <div class="modal-content" on:click|stopPropagation>
      <div class="modal-header">
        <h2>도움말, 여기 색깔 흰색or다른색</h2>
        <button class="close-button" on:click={handleClose}><X /></button>
      </div>
      <div class="modal-body">
        <div class="help-content">
          <h3>{helpPages[currentPageIndex].title}</h3>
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
    background-color: rgba(0, 0, 0, 0.6);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 3000;
  }
  .modal-content {
    width: 100%; /* 모달 최대 너비를 키워서 사이즈 증가 */
    max-width: 1000px;
    background: white;
    border-radius: 13px; /* 모달 테두리 둥글게 */
    box-shadow: 0 5px 20px rgba(0, 0, 0, 0.3);
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  .modal-header {
    padding: 24px 32px; /* 내부 여백 증가 */
    border-bottom: 1px solid #eee;
    display: flex;
    justify-content: space-between;
    align-items: center;
    background-color: #f9f9f9; /* 도움말헤더 배경색 변경 */
  }
  .modal-header h2 {
    margin: 0; /* 제목 글자 크기 증가 */
    font-size: 1.8rem;
    color: black; /*  폰트 색상 검은색 */
  }
  .close-button {
    background: none;
    border: none;
    cursor: pointer;
    padding: 4px;
    line-height: 1;
    color: black; /*  폰트 색상 검은색 */
  }
  .modal-body {
    padding: 32px; /* 내부 여백 증가 */
    min-height: 250px; /* 최소 높이 증가 */
    display: flex;
    align-items: center;
  }
  .help-content {
    width: 100%;
  }
  .help-content h3 {
    margin-top: 0;
    margin-bottom: 20px;
    color: black; /* 폰트 색상 검은색 */
    font-size: 2rem; /* 소제목 글자 크기 증가 */
  }
  .help-content p {
    line-height: 1.8; /* 줄 간격 */
    color: #333;
    font-size: 1.4rem; /* 본문 글자크기 */
  }
  .modal-footer {
    padding: 20px 32px; /* 내부 여백 증가 */
    border-top: 1px solid #eee;
    display: flex;
    justify-content: space-between;
    align-items: center;
    background-color: #f9f9f9; /* 하단바 배경 */
  }
  .page-indicator {
    font-size: 1rem; /* 글자 크기 증가 */
    color: black; /* 폰트 색상 진하게 */
  }
  .navigation-buttons {
    display: flex;
    gap: 10px;
  }
  .nav-button {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 10px 20px; /* 버튼크기 */
    border: 1px solid #757a7c;
    background-color: #fff;
    border-radius: 6px;
    cursor: pointer;
    transition: background-color 0.2s;
    font-size: rem; /* 버튼크기 */
    color: black; /*버튼폰트색 */
  }
  .nav-button:hover:not(:disabled) {
    background-color: #ecf0f1;
  }
  .nav-button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
</style>
