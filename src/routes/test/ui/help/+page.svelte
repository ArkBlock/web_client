<script>
  const helpPages = [
    [
      "이 프로그램은 사용자가 원하는 AI모델을 구현하고 테스트 할 수 있는 프로그램입니다.",
      "상단 툴바에서 [레이어 블록] 과 [매개변수 블럭]을 선택 후 각각의 블럭들을 사용해 연결해 나만의 모델을 만들어보세요."
    ],
    [
      "[레이어 블록]을 드래그 앤 드롭으로 화면에 배치 후 [매개변수 블럭]을 안에 집어넣을 수 있습니다.",
      "[매개변수 블록]은 화면에 배치가 불가능합니다."
    ],
    [
      "툴바의 [쓰레기통] 아이콘을 누르면 화면에 생성한 블록들이 모두 삭제됩니다.",
      "툴바의 [?] 아이콘을 누르면 도움말을 보실 수 있습니다.",
      "툴바의 [파일] 아이콘을 누르면 생성된 블럭정보를 저장 할 수 있습니다."
    ],
    [
      "우클릭 후 드래그 할 경우 여러개의 블럭을 동시선택 할 수 있습니다.",
      "Shift를 누른채로 블럭을 클릭하면 원하는 블럭들이 선택되어 따로 이동이 가능합니다."
    ]
  ];

  let currentPage = 0;

  function nextPage() {
    if (currentPage < helpPages.length - 1) {
      currentPage += 1;
    }
  }

  function prevPage() {
    if (currentPage > 0) {
      currentPage -= 1;
    }
  }
</script>

<main>
  <h1>도움말</h1>
  <ul>
    {#each helpPages[currentPage] as text (text)}
      <li>{text}</li>
    {/each}
  </ul>

  <div class="buttons">
    <button class="pre-btn" on:click={prevPage} disabled={currentPage === 0}>← 이전 페이지</button>

    <a href="/">
      <button>돌아가기</button>
    </a>

    <button class="next-btn" on:click={nextPage} disabled={currentPage === helpPages.length - 1}
      >다음 페이지 →</button
    >
  </div>
</main>

<style>
  main {
    max-width: 720px;
    margin: 2rem auto;
    padding: 1rem 2rem;
    font-family: "Segoe UI", Tahoma, Geneva, Verdana, sans-serif;
    color: #111;
    background: #f9f9f9;
    border-radius: 12px;
    box-shadow: 0 4px 12px rgb(0 0 0 / 0.1);
  }

  h1 {
    text-align: center;
    margin-bottom: 1.5rem;
    font-weight: 700;
    font-size: 1.8rem;
    color: #222;
  }

  ul {
    list-style: inside disc;
    line-height: 1.6;
    font-size: 1.15rem;
    padding-left: 1rem;
  }

  li {
    margin-bottom: 1rem;
  }

  .buttons {
    display: flex;
    justify-content: space-between;
    margin-top: 2rem;
  }

  button {
    padding: 0.5rem 1.2rem;
    font-size: 1rem;
    background: #007bff;
    color: white;
    border: none;
    border-radius: 8px;
    cursor: pointer;
  }

  button:disabled {
    background: #ccc;
    cursor: not-allowed;
  }
</style>
