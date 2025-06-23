<script lang="ts">
  import "$lib/assets/styles/style.css";
</script>

<svelte:head>
  <script src="/assets/scripts/script.js"></script>
</svelte:head>

<header>DeepLearning with Block</header>

<aside class="sidebar-left">
  <h3>블록 라이브러리</h3>
  <div class="block-template input" data-type="input">
    <div class="block-title">입력 블록</div>
    <div class="block-desc">데이터를 입력받습니다</div>
  </div>
  <div class="block-template" data-type="process">
    <div class="block-title">처리 블록</div>
    <div class="block-desc">데이터를 처리합니다</div>
  </div>
  <div class="block-template output" data-type="output">
    <div class="block-title">출력 블록</div>
    <div class="block-desc">결과를 출력합니다</div>
  </div>
  <div class="block-template" data-type="conv">
    <div class="block-title">합성곱 블록</div>
    <div class="block-desc">CNN 레이어</div>
  </div>
  <div class="block-template" data-type="dense">
    <div class="block-title">Dense 블록</div>
    <div class="block-desc">완전연결 레이어</div>
  </div>
  <div class="block-template" data-type="activation">
    <div class="block-title">활성화 블록</div>
    <div class="block-desc">활성화 함수</div>
  </div>
</aside>

<aside class="sidebar-right">
  <div class="info-text">
    <strong>사용법:</strong><br />
    • 왼쪽에서 블록을 드래그하여 캔버스에 배치<br />
    • 블록의 연결점을 드래그하여 다른 블록과 연결<br />
    • 연결선을 클릭하여 삭제<br />
    • 블록에 마우스를 올리면 X 버튼으로 블록 삭제<br />
    • 마우스 휠로 확대/축소<br />
    • 마우스 드래그로 캔버스 이동
  </div>
</aside>

<main>
  <div id="canvas-container">
    <div id="canvas-background"></div>
    <svg class="canvas-svg" id="connectionSvg">
      <defs>
        <marker
          id="endpoint"
          markerWidth="8"
          markerHeight="8"
          refX="4"
          refY="4"
          markerUnits="strokeWidth"
        >
          <circle cx="4" cy="4" r="3" fill="#2980b9" stroke="#fff" stroke-width="1" />
        </marker>
      </defs>
    </svg>
    <div id="canvas-content"></div>
    <div class="canvas-info">
      확대/축소: 마우스 휠 | 이동: 마우스 드래그
      <br />줌: <span id="zoom-level">100%</span> | 위치: (<span id="pos-x">0</span>,
      <span id="pos-y">0</span>)
    </div>
    <div class="zoom-controls">
      <button class="zoom-btn" id="zoom-in">+</button>
      <button class="zoom-btn" id="zoom-out">-</button>
      <button class="zoom-btn reset-btn" id="reset-view">리셋</button>
    </div>
  </div>
</main>

<footer>Ready for block coding - 블록을 드래그하여 딥러닝 모델을 설계하세요</footer>
