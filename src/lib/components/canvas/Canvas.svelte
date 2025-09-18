<script>
  // @ts-nocheck
  /* eslint-disable */
  import { onMount, onDestroy } from "svelte";
  import { browser } from "$app/environment";
  import { get, writable } from "svelte/store";
  import Tabs from "$lib/components/modals/resultTapMenu/Tabs.svelte";
  import Block from "./Block.svelte";
  import ConnectionLine from "./ConnectionLine.svelte";
  import HelpModal from "$lib/components/modals/HelpModal.svelte";
  import EpochControlModal from "../modals/EpochControlModal.svelte";
  import ConfirmationModal from "$lib/components/modals/ConfirmationModal.svelte";
  import SaveProjectModal from "$lib/components/modals/SaveProjectModal.svelte";
  import Toast from "$lib/components/canvas/Toast.svelte";
  import RuntimeErrorModal from "$lib/components/modals/RuntimeErrorModal.svelte";
  import {
    AlertTriangle,
    HelpCircle,
    Trash2,
    Save,
    CodeXml,
    Plus,
    Minus,
    X,
    RefreshCw,
    Copy,
    Download,
    AlertCircle,
    FileText,
    ArrowDownNarrowWide
  } from "@lucide/svelte";
  import {
    convertToServerFormat,
    restoreBlocksFromServer,
    restoreConnectionsFromServer,
    getNextBlockId
  } from "$lib/utils/projectFormat.js";
  import { Highlight } from "svelte-highlight";
  import python from "svelte-highlight/languages/python";
  import CodeLineNumbers from "$lib/components/external/CodeLineNumbers.svelte";
  import { mode } from "mode-watcher";
  import { createProject, deleteProject, updateProject } from "$lib/api/project.js";
  import { goto } from "$app/navigation";

  import github from "svelte-highlight/styles/github";
  import githubDark from "svelte-highlight/styles/github-dark";

  import OptimizeModal from "../modals/OptimizeModal.svelte";
  import LogListModal from "../modals/LogListModal.svelte";

  import { PUBLIC_APP_BASE } from "$env/static/public";
  import { toast } from "svelte-sonner";
  import Dagre from "@dagrejs/dagre";

  export let blocks = writable([]);
  export const canvasView = writable({
    x: 0,
    y: 0,
    zoom: 1
  });
  /**
   * { id: 'conn-123', from: 'block-id-1', to: 'block-id-2' } 형태의 객체 배열
   */
  export const connections = writable([]);
  /**
   * Set 객체를 저장하는 writable 스토어 (블록 ID들의 집합)
   * Set을 사용하여 중복을 방지하고 빠르게 블록 ID를 찾을 수 있습니다.
   */
  export const selectedBlocks = writable(new Set());

  let isCodeView = false;
  let generatedCode = "";
  let connecting = null;
  let mousePos = { x: 0, y: 0 };
  let isPanning = false;
  let panStart = { x: 0, y: 0 };
  let viewStart = { x: 0, y: 0 };
  let isSelecting = false;
  let selectionStartPos = { x: 0, y: 0 };
  let selectionRect = { x: 0, y: 0, width: 0, height: 0 };
  let isMovingSelectedGroup = false;
  let selectedBlockMoveStartPos = { x: 0, y: 0 };
  let blockOriginalPositions = new Map();
  let socket = null;
  let apiResponse = "학습하기 버튼을 눌러 시작하세요.";
  let isConnected = false;
  let runId = null;
  let summary = null;
  let detailed_summary = null;
  let showResultModal = false;
  let liveTrainingData = null;
  let showHelpModal = false;
  let showLogListModal = false;
  let errorMessages = [];
  let showConfirmClearModal = false;
  let showDisabledBlockModal = false;
  let isEpochModalOpen = false;
  let trainingEpochs = 10;
  let trainingBatchSize = 128;
  let trainingOptimizer = "adam";
  let trainingLearningRate = 0.001;
  let trainingLoss = "sparse_categorical_crossentropy";

  //프로젝트 복사할때 저장할 변수
  let currentProjectId;
  let currentProjectName = "";
  let currentProjectDescription = "";

  //복사한거 담아놓을 배열
  let copiedBlocks = [];
  // 오류가 있는 블록 ID들 저장용
  let errorBlockIds = new Set();
  // 최적화된 블록 ID들 저장용
  let optimizedBlockIds = new Set();
  // 오류 말풍선 표시 여부
  let showErrorblocks = false;

  /**
   * 오류 블록과 관련된 구성 추적 변수
   * 오류가 발생했을 때의 블록 구성 저장
   */
  let errorConfiguration = null;

  //저장버튼 모달
  let showSaveModal = false;

  // 토스트 알림 관련
  let showToast = false;
  let toastMessage = "";
  let toastType = "success";

  // 런타임 오류 모달 관련
  let showRuntimeErrorModal = false;
  let runtimeErrorMessage = "";

  let mouseCanvasX = 0;
  let mouseCanvasY = 0;

  // 실행 취소/다시 실행을 위한 히스토리 관리
  let history = [];
  let historyIndex = -1;

  const MAX_HISTORY = 50; // 최대 히스토리 개수

  // 블록 값이 변경되었는지 확인하는 함수
  function hasBlockValueChanged(oldBlock, newBlock) {
    // 블록 타입이 다르면 변경된 것으로 간주
    if (oldBlock.apiData?.type !== newBlock.apiData?.type) {
      return true;
    }

    // 옵션이 없는 경우 (dataset 등)는 변경되지 않은 것으로 간주
    if (!oldBlock.apiData?.options || !newBlock.apiData?.options) {
      return false;
    }

    const oldOptions = oldBlock.apiData.options;
    const newOptions = newBlock.apiData.options;

    // 옵션 개수가 다르면 변경된 것으로 간주
    if (oldOptions.length !== newOptions.length) {
      return true;
    }

    // 각 옵션의 값을 비교
    for (let i = 0; i < oldOptions.length; i++) {
      const oldOption = oldOptions[i];
      const newOption = newOptions[i];

      // 옵션 키가 다르면 변경된 것으로 간주
      if (oldOption.key !== newOption.key) {
        return true;
      }

      // 옵션 값이 다르면 변경된 것으로 간주
      if (oldOption.value !== newOption.value) {
        return true;
      }
    }

    return false;
  }

  // 캔버스 상태를 저장하는 함수
  function saveCanvasState(action = "") {
    const currentState = {
      blocks: JSON.parse(JSON.stringify(get(blocks))),
      connections: JSON.parse(JSON.stringify(get(connections))),
      canvasView: JSON.parse(JSON.stringify(get(canvasView))),
      selectedBlocks: JSON.parse(JSON.stringify(Array.from(get(selectedBlocks)))),
      optimizedBlockIds: JSON.parse(JSON.stringify(Array.from(optimizedBlockIds))),
      action: action,
      timestamp: Date.now()
    };

    // 현재 인덱스 이후의 히스토리 제거 (새로운 액션으로 인해)
    history = history.slice(0, historyIndex + 1);

    // 새 상태 추가
    history.push(currentState);
    historyIndex++;

    // 최대 히스토리 개수 제한 (50개 까지임임)
    if (history.length > MAX_HISTORY) {
      history.shift();
      historyIndex--;
    }
  }

  // 히스토리에서 상태 복원하는 함수
  function restoreCanvasState(index) {
    if (index < 0 || index >= history.length) return;

    const state = history[index];
    blocks.set(state.blocks);
    connections.set(state.connections);
    canvasView.set(state.canvasView);
    selectedBlocks.set(new Set(state.selectedBlocks));
    optimizedBlockIds = new Set(state.optimizedBlockIds);
    historyIndex = index;
  }

  // 실행 취소
  function undo() {
    if (historyIndex > 0) {
      historyIndex--;
      restoreCanvasState(historyIndex);
      // getNextBlockId 동기화
      getNextBlockId(get(blocks));
    }
  }

  // 다시 실행
  function redo() {
    if (historyIndex < history.length - 1) {
      historyIndex++;
      restoreCanvasState(historyIndex);
      // getNextBlockId 동기화
      getNextBlockId(get(blocks));
    }
  }

  $: gridSize = 20 * $canvasView.zoom;
  $: gridPositionX = $canvasView.x % gridSize;
  $: gridPositionY = $canvasView.y % gridSize;

  let splitterPosition = 60;
  let isDraggingSplitter = false;
  let splitterStartX = 0;
  let splitterStartPosition = 0;
  let isLoadingCode = false;
  let codeErrors = [];
  let lastBlocksHash = "";

  // WebSocket URL을 환경 변수 기반으로 설정
  const WS_URL = `${PUBLIC_APP_BASE.replace("https://", "wss://").replace("http://", "ws://")}/api/v1/ws/train`;
  const CODE_PYTHON_URL = `/api/v1/train/code`;
  const ERROR_PYTHON_URL = `/api/v1/train/error`;

  // 회원가입/로그인 관련 변수
  //authUser에는 id, email, username, created_at있음
  export let authUser;

  /** @type {ProjectResponse | undefined} */
  export let project = null;
  /** @type {ProjectSimpleResponse | undefined} */
  export let projectInfo = null;
  /** @type {string | null} */
  export let projectId = null;

  let isPasting = false;

  // 캔버스에 마우스 이동 이벤트 연결 필요!
  function handleCanvasMouseMoveForPaste(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const scale = $canvasView.zoom;
    mouseCanvasX = (e.clientX - rect.left - $canvasView.x) / scale;
    mouseCanvasY = (e.clientY - rect.top - $canvasView.y) / scale;
  }

  // --- 키다운 핸들러를 컴포넌트 외부에 선언 (중복 등록 방지) ---
  function handleKeyDown(e) {
    // 입력창(또는 contenteditable)에 포커스가 있으면 단축키 동작하지 않음
    const tag = document.activeElement?.tagName;
    const isInput =
      tag === "INPUT" || tag === "TEXTAREA" || document.activeElement?.isContentEditable;
    if (isInput) return;

    // 복사
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "c") {
      const selected = Array.from(get(selectedBlocks)).map(Number); // enforce int
      if (selected.length > 0) {
        // 깊은 복사로 블록 데이터 복사 (중복 제거)
        const uniqueSelected = [...new Set(selected)]; // 중복 ID 제거
        copiedBlocks = get(blocks)
          .filter((b) => uniqueSelected.includes(b.id))
          .map((b) => ({
            ...JSON.parse(JSON.stringify(b)),
            x: isNaN(b.x) || b.x === undefined ? 0 : b.x,
            y: isNaN(b.y) || b.y === undefined ? 0 : b.y
          }));
      } else {
        copiedBlocks = []; // 선택된 블록이 없으면 복사 배열 초기화
      }
    }

    // 전체 선택 Ctrl+A
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a") {
      const allBlockIds = get(blocks).map((b) => b.id);
      if (allBlockIds.length > 0) {
        selectedBlocks.set(new Set(allBlockIds));
      }
      e.preventDefault();
    }

    // 붙여넣기 (마우스 위치 기준으로함함)
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "v") {
      if (isPasting) return;
      if (copiedBlocks.length > 0) {
        isPasting = true;
        saveCanvasState("paste");
        // 붙여넣기 시점의 마우스 위치를 캔버스 좌표계로 변환
        let pasteX = 0,
          pasteY = 0;
        const canvas = document.getElementById("canvas-container");
        if (canvas && typeof e.clientX === "number" && typeof e.clientY === "number") {
          const rect = canvas.getBoundingClientRect();
          const scale = $canvasView.zoom;
          pasteX = (e.clientX - rect.left - $canvasView.x) / scale;
          pasteY = (e.clientY - rect.top - $canvasView.y) / scale;
        } else {
          pasteX = mouseCanvasX;
          pasteY = mouseCanvasY;
        }
        const safeCopiedBlocks = copiedBlocks.map((b) => ({
          ...b,
          x: isNaN(b.x) || b.x === undefined ? 0 : b.x,
          y: isNaN(b.y) || b.y === undefined ? 0 : b.y
        }));
        let dx = 0,
          dy = 0;
        if (safeCopiedBlocks.length === 1) {
          dx = pasteX - safeCopiedBlocks[0].x;
          dy = pasteY - safeCopiedBlocks[0].y;
        } else {
          const avgX = safeCopiedBlocks.reduce((sum, b) => sum + b.x, 0) / safeCopiedBlocks.length;
          const avgY = safeCopiedBlocks.reduce((sum, b) => sum + b.y, 0) / safeCopiedBlocks.length;
          dx = pasteX - avgX;
          dy = pasteY - avgY;
        }
        const oldToNewId = {};
        const currentBlocks = get(blocks);
        let nextId = currentBlocks.length > 0 ? Math.max(...currentBlocks.map((b) => b.id)) + 1 : 1;
        safeCopiedBlocks.forEach((b) => {
          oldToNewId[Number(b.id)] = nextId++;
        });
        const clamp = (val, min, max) => Math.max(min, Math.min(max, val));
        const pasted = safeCopiedBlocks.map((b) => ({
          ...b,
          id: oldToNewId[Number(b.id)],
          x: b.x + dx, // unclamped
          y: b.y + dy // unclamped
        }));
        const allConnections = get(connections);
        const copiedBlockIds = safeCopiedBlocks.map((b) => Number(b.id));
        const pastedConnections = allConnections
          .filter(
            (c) => copiedBlockIds.includes(Number(c.from)) && copiedBlockIds.includes(Number(c.to))
          )
          .map((c) => ({
            id: `conn_${oldToNewId[Number(c.from)]}_${oldToNewId[Number(c.to)]}`,
            from: oldToNewId[Number(c.from)],
            to: oldToNewId[Number(c.to)]
          }));
        blocks.update((bs) => [...bs, ...pasted]);
        connections.update((cs) => [...cs, ...pastedConnections]);
        selectedBlocks.set(new Set(pasted.map((b) => b.id)));
        getNextBlockId([...get(blocks), ...pasted]);
        checkAndClearErrorsOnConfigChange();
        // 붙여넣기 하고 나서 복사배열을 안지움(계속 붙여넣기 ㅆㄱㄴㄴ)
        setTimeout(() => {
          isPasting = false;
        }, 150);
      }
      e.preventDefault();
    }

    // 삭제
    if (e.key === "Delete" || e.key === "Backspace") {
      const selected = Array.from(get(selectedBlocks)).map(Number); // enforce int
      if (selected.length > 0) {
        saveCanvasState("delete");
        blocks.update((bs) => bs.filter((b) => !selected.includes(b.id)));
        connections.update((conns) =>
          conns.filter(
            (c) => !selected.includes(Number(c.from)) && !selected.includes(Number(c.to))
          )
        );
        selected.forEach((b) => optimizedBlockIds.delete(b));
        selectedBlocks.set(new Set());
        checkAndClearErrorsOnConfigChange();
      }
      e.preventDefault();
    }

    // Ctrl+Z
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !e.shiftKey) {
      undo();
      e.preventDefault();
    }

    // Ctrl+Y , Ctrl+Shift+Z 둘다 가능
    if (
      (e.ctrlKey || e.metaKey) &&
      (e.key.toLowerCase() === "y" || (e.key.toLowerCase() === "z" && e.shiftKey))
    ) {
      redo();
      e.preventDefault();
    }

    // 저장 (Ctrl+S)
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
      if (authUser) {
        handleSaveClick();
      } else {
        showToastMessage("로그인이 필요한 기능입니다!", "error");
      }
      e.preventDefault();
    }
  }

  let keydownRegistered = false;
  let keydownHandler = null;

  // 프로젝트 정보가 변경될 때 currentProjectName과 currentProjectDescription 동기화
  $: if (projectInfo) {
    const newName = projectInfo.name;
    const newDescription = projectInfo.description || "";

    // 값이 실제로 변경되었을 때만 업데이트
    if (currentProjectName !== newName) {
      currentProjectName = newName;
    }
    if (currentProjectDescription !== newDescription) {
      currentProjectDescription = newDescription;
    }
  }

  // 프로젝트 정보를 서버에서 다시 불러오는 함수
  async function refreshProjectInfo() {
    if (currentProjectId) {
      try {
        const updatedProjectInfo = await getProjectInfo(currentProjectId);
        if (updatedProjectInfo) {
          // 프로젝트 정보 업데이트
          projectInfo = updatedProjectInfo;
          currentProjectName = updatedProjectInfo.name;
          currentProjectDescription = updatedProjectInfo.description || "";
        }
      } catch (error) {
        console.error("프로젝트 정보 새로고침 실패:", error);
      }
    }
  }

  try {
    if (project && project.data) {
      // 프로젝트 데이터가 있으면 복원
      const restoredBlocks = restoreBlocksFromServer(project.data);
      const restoredConnections = restoreConnectionsFromServer(project.data);

      // 최적화된 블록 ID 복원 (metadata에서 optimized_blocks 필드 사용)
      const serverOptimizedIds = project.data.metadata?.optimized_blocks || [];
      optimizedBlockIds = new Set(serverOptimizedIds);

      blocks.set(restoredBlocks);
      connections.set(restoredConnections);
      canvasView.set({
        x: project.data.metadata?.camera?.pos?.[0] ?? 0,
        y: project.data.metadata?.camera?.pos?.[1] ?? 0,
        zoom: project.data.metadata?.camera?.zoom ?? 1
      });

      // getNextBlockId 동기화 - 로드된 블록들로 업데이트
      getNextBlockId(restoredBlocks);

      // 초기 상태를 히스토리에 저장
      saveCanvasState("load_project");

      // 현재 프로젝트 ID 저장
      currentProjectId = projectId;

      if (projectInfo) {
        currentProjectName = projectInfo.name;
        currentProjectDescription = projectInfo.description || "";
      }
      copiedBlocks = []; // 프로젝트 불러오기 시 복사 버퍼 초기화
    } else {
      copiedBlocks = []; // 새 프로젝트 시작 시 복사 버퍼 초기화
    }
  } catch (error) {
    console.error("프로젝트 로딩 오류:", error);
    showToastMessage("프로젝트를 불러오는 중 오류가 발생했습니다.", "error");
    copiedBlocks = []; // 오류 시에도 복사 버퍼 초기화
  }

  onMount(async () => {
    const localProjectRaw = localStorage.getItem("temp.project");

    if (!project && localProjectRaw) {
      const localProject = JSON.parse(localProjectRaw);

      const restoredBlocks = restoreBlocksFromServer(localProject);
      const restoredConnections = restoreConnectionsFromServer(localProject);

      // 최적화된 블록 ID 복원 (metadata에서 optimized_blocks 필드 사용)
      const serverOptimizedIds = localProject.metadata?.optimized_blocks || [];
      optimizedBlockIds = new Set(serverOptimizedIds);

      blocks.set(restoredBlocks);
      connections.set(restoredConnections);
      canvasView.set({
        x: localProject.metadata?.camera?.pos?.[0] ?? 0,
        y: localProject.metadata?.camera?.pos?.[1] ?? 0,
        zoom: localProject.metadata?.camera?.zoom ?? 1
      });

      getNextBlockId(restoredBlocks);
      saveCanvasState("load_project");

      currentProjectName = localProject.metadata?.name || "임시 저장";
      currentProjectDescription =
        localProject.metadata?.description || "임시 저장된 프로젝트입니다.";

      copiedBlocks = [];
    } else if (!project) {
      // 완전 새 프로젝트
      currentProjectId = undefined;
      currentProjectName = "";
      currentProjectDescription = "";
      blocks.set([]);
      connections.set([]);
      canvasView.set({ x: 0, y: 0, zoom: 1 });
      getNextBlockId([]);
      saveCanvasState("new_project");
      copiedBlocks = [];
    }

    // 주기적인 임시 저장 기능
    setInterval(() => {
      let blockList, connectionList, canvas;
      blocks.subscribe((v) => (blockList = v))();
      connections.subscribe((v) => (connectionList = v))();
      canvasView.subscribe((v) => (canvas = v))();

      const compile = {
        optimizer: {
          type: trainingOptimizer,
          learning_rate: trainingLearningRate
        },
        loss: trainingLoss,
        metrics: ["accuracy"]
      };
      const fit = {
        epochs: trainingEpochs,
        batch_size: trainingBatchSize
      };

      const projectData = convertToServerFormat(
        blockList,
        connectionList,
        canvas,
        "임시 저장",
        "임시 저장 프로젝트입니다.",
        compile,
        fit,
        Array.from(optimizedBlockIds)
      );

      localStorage.setItem("temp.project", JSON.stringify(projectData));
    }, 1000);

    // 네트워크 상태 변화 이벤트 리스너 추가
    if (browser) {
      window.addEventListener("online", handleNetworkChange);
      window.addEventListener("offline", handleNetworkChange);
    }
  });

  function handleBlockFocus(blockId) {
    blocks.update((bs) =>
      bs.map((b) => (b.id === blockId ? { ...b, zIndex: ++zIndexCounter } : b))
    );
    selectedBlocks.set(new Set([blockId]));
  }

  // 블록 드래그 떨어트리면 호출됨!!!!
  function handleDrop(e) {
    e.preventDefault();

    const data = e.dataTransfer.getData("application/json");
    if (!data) return;
    let dragData;
    try {
      dragData = JSON.parse(data);
    } catch (err) {
      console.error("handleDrop JSON parse 오류 발생했습니다.", err);
      return;
    }

    // 마우스 위치 계산
    const rect = e.currentTarget.getBoundingClientRect();
    const scale = $canvasView.zoom;
    const dropX = (e.clientX - rect.left - $canvasView.x) / scale;
    const dropY = (e.clientY - rect.top - $canvasView.y) / scale;

    if (dragData.type === "model" && dragData.modelData) {
      const currentBlocks = get(blocks);
      const currentMaxId =
        currentBlocks.length > 0 ? Math.max(...currentBlocks.map((b) => b.id)) : 0;
      const offset = currentMaxId + 1;
      let modelBlocks = restoreBlocksFromServer(dragData.modelData);
      let modelConnections = restoreConnectionsFromServer(dragData.modelData);
      // 중심점 계산
      let minX = Math.min(...modelBlocks.map((b) => b.x));
      let minY = Math.min(...modelBlocks.map((b) => b.y));
      let maxX = Math.max(...modelBlocks.map((b) => b.x));
      let maxY = Math.max(...modelBlocks.map((b) => b.y));
      let centerX = (minX + maxX) / 2;
      let centerY = (minY + maxY) / 2;
      // 드롭 위치에 맞게 전체 이동
      const dx = dropX - centerX;
      const dy = dropY - centerY;
      modelBlocks = modelBlocks.map((b) => ({ ...b, id: b.id + offset, x: b.x + dx, y: b.y + dy }));
      modelConnections = modelConnections.map((c) => ({
        ...c,
        from: c.from + offset,
        to: c.to + offset,
        id: `conn-${c.from + offset}-${c.to + offset}`
      }));
      blocks.update((bs) => [...bs, ...modelBlocks]);
      connections.update((cs) => [...cs, ...modelConnections]);
      saveCanvasState("drop_model");
      return;
    }

    // disabled 블록 체크
    if (dragData.disabled) {
      showDisabledBlockModal = true;
      return;
    }

    // 기존 블록 드롭 처리 (복구)
    const newBlock = {
      id: getNextBlockId(get(blocks)),
      ...dragData,
      title: dragData.title, // 언더바를 공백으로 바꾸지 않음
      x: dropX,
      y: dropY,
      apiData: dragData.apiDataTemplate
        ? JSON.parse(JSON.stringify(dragData.apiDataTemplate))
        : null,
      parameterChild: null
    };
    blocks.update((list) => [...list, newBlock]);
    checkInputOutputCount && checkInputOutputCount();
    saveCanvasState && saveCanvasState("add_block");
  }

  /**
   * 위상 정렬(Topological Sort)을 통해 모델의 실행 순서를 결정하는 함수
   * @returns {{sortedBlocks: object[], oldIdToNewIdMap: Map, newIdToNextIdsMap: Map} | {error: string}}
   */
  function getTopologicalOrder() {
    const allBlocks = get(blocks);
    const allConnections = get(connections);

    const inDegree = new Map(allBlocks.map((b) => [b.id, 0]));
    const adj = new Map(allBlocks.map((b) => [b.id, []]));

    for (const conn of allConnections) {
      if (inDegree.has(conn.to)) {
        inDegree.set(conn.to, inDegree.get(conn.to) + 1);
        adj.get(conn.from)?.push(allBlocks.find((b) => b.id === conn.to));
      }
    }

    // 연결된 블록만 대상으로 위상정렬을 수행하도록 수정
    // 1. 연결된 블록 ID만 추출
    const connectedBlockIds = new Set();
    allConnections.forEach((c) => {
      connectedBlockIds.add(c.from);
      connectedBlockIds.add(c.to);
    });
    const connectedBlocks = allBlocks.filter((b) => connectedBlockIds.has(b.id));

    // 2. 연결된 블록 중에서 시작점(입력 0개)만 추출
    const startNodes = connectedBlocks.filter((b) => inDegree.get(b.id) === 0);
    const datasetBlocks = startNodes.filter(
      (b) => b.apiData.type === "dataset" || b.apiData.type === "custom_dataset"
    );

    if (datasetBlocks.length === 0)
      return {
        error:
          "모델의 시작점 역할을 하는 데이터셋 블록이 없습니다.\n# 사이드바에서 데이터셋 블록을 추가해주세요."
      };
    if (datasetBlocks.length > 1)
      return {
        error: `모델은 하나의 데이터셋 블록으로 시작해야 합니다.\n# 현재 시작 블록이 ${datasetBlocks.length}개 입니다.`
      };

    const queue = [datasetBlocks[0]];
    const sortedBlocks = [];
    const visited = new Set([datasetBlocks[0].id]);

    while (queue.length > 0) {
      const currentBlock = queue.shift();
      sortedBlocks.push(currentBlock);

      const neighbors = adj.get(currentBlock.id) || [];
      for (const neighbor of neighbors) {
        if (!visited.has(neighbor.id)) {
          inDegree.set(neighbor.id, inDegree.get(neighbor.id) - 1);
          if (inDegree.get(neighbor.id) === 0) {
            visited.add(neighbor.id);
            queue.push(neighbor);
          }
        }
      }
    }

    // 연결된 블록만 사용, 연결 안된 블록은 무시
    if (sortedBlocks.length === 0) {
      return { error: "모델의 시작점 역할을 하는 데이터셋 블록이 없거나 연결된 블록이 없습니다." };
    }

    // 정렬된 순서에 따라 새로운 순차적 ID 부여
    const oldIdToNewIdMap = new Map();
    const newIdToNextIdsMap = new Map();
    sortedBlocks.forEach((block, index) => {
      const newId = index + 1; // 1부터 시작하는 ID
      oldIdToNewIdMap.set(block.id, newId);
    });

    sortedBlocks.forEach((block) => {
      const newCurrentId = oldIdToNewIdMap.get(block.id);
      const nextOriginalBlocks = adj.get(block.id) || [];
      const nextNewIds = nextOriginalBlocks.map((b) => oldIdToNewIdMap.get(b.id));
      newIdToNextIdsMap.set(newCurrentId, nextNewIds);
    });

    return { sortedBlocks, oldIdToNewIdMap, newIdToNextIdsMap };
  }

  function generateTrainingJSON(showModalOnError = true) {
    if (get(blocks).length === 0) {
      if (showModalOnError) {
        errorMessages = ["캔버스에 연결된 블록이 없습니다."];
      }
      return null;
    }

    const orderResult = getTopologicalOrder();
    if (orderResult.error) {
      if (showModalOnError) {
        errorMessages = [orderResult.error];
      }
      return null;
    }

    const { sortedBlocks, oldIdToNewIdMap, newIdToNextIdsMap } = orderResult;

    // 1. inputs 배열 생성 (새로운 형식)
    const datasetBlock = sortedBlocks[0];
    const datasetNewId = oldIdToNewIdMap.get(datasetBlock.id);

    // 안전한 데이터 접근
    const datasetApiData = datasetBlock.apiData || {};
    const isCustomInput = datasetApiData.type === "custom_dataset";
    const inputs = [
      {
        id: datasetNewId,
        type: isCustomInput ? "custom" : datasetBlock.title.toLowerCase().replace(/ /g, "_"),
        options: isCustomInput ? { custom_id: datasetApiData.custom_id } : {},
        next_ids: newIdToNextIdsMap.get(datasetNewId) || [],
        image_size: isCustomInput ? datasetApiData.image_size : null
      }
    ];

    // 2. layers 배열 생성
    const layers = [];
    for (let i = 1; i < sortedBlocks.length; i++) {
      const currentBlock = sortedBlocks[i];
      const newId = oldIdToNewIdMap.get(currentBlock.id);

      // 안전한 데이터 접근
      const blockApiData = currentBlock.apiData || {};
      const blockType = blockApiData.type || "unknown";

      const optionsObject = {};

      if (blockApiData.options) {
        blockApiData.options.forEach((opt) => {
          const key = opt.key;
          let value = opt.value;
          // fileInfo는 무조건 제외
          if (key === "fileInfo") return;

          // 값이 null/undefined/빈문자열이어도 select/number/number[]/boolean/text 타입은 기본값 포함
          if (
            value === null ||
            value === undefined ||
            (typeof value === "string" && value.trim() === "")
          ) {
            if (["select", "number", "number[]", "boolean", "text"].includes(opt.type)) {
              optionsObject[key] = value;
              return;
            } else {
              return;
            }
          }

          if (
            [
              "filters",
              "kernel_size",
              "kernel_size[]",
              "strides",
              "pool_size",
              "cropping",
              "padding",
              "dims",
              "target_shape",
              "units",
              "seed",
              "input_dim",
              "output_dim",
              "depth_multiplier",
              "n",
              "size"
            ].includes(key)
          ) {
            let parsedValue = [];
            if (typeof value === "number") parsedValue = [value];
            else if (typeof value === "string") {
              parsedValue = value
                .split(",")
                .map((s) => parseInt(s.trim(), 10))
                .filter((n) => !isNaN(n));
            }
            // 무조건 옵션에 포함 (비어있으면 원래 값 그대로)
            if (parsedValue.length > 0) {
              const finalValue = parsedValue.length === 1 ? parsedValue[0] : parsedValue;
              optionsObject[key] = finalValue;
            } else {
              optionsObject[key] = value;
            }
          } else {
            optionsObject[key] = value;
          }
        });
      }
      layers.push({
        id: newId,
        type: blockType,
        options: optionsObject,
        next_ids: newIdToNextIdsMap.get(newId) || []
      });
    }

    // 3. metadata 필드 생성 (새로운 형식)
    const metadata = {
      name: currentProjectName,
      description: currentProjectDescription,
      camera: {
        pos: [get(canvasView).x, get(canvasView).y],
        zoom: get(canvasView).zoom
      },
      block_pos: get(blocks).map((block) => ({
        id: oldIdToNewIdMap.get(block.id),
        pos: [block.x, block.y]
      }))
    };

    // 4. 최종 JSON 객체 조립
    return {
      version: 1,
      inputs: inputs,
      layers: layers,
      compile: {
        optimizer: {
          type: trainingOptimizer,
          learning_rate: trainingLearningRate
        },
        loss: trainingLoss,
        metrics: ["accuracy"]
      },
      fit: {
        epochs: trainingEpochs,
        batch_size: trainingBatchSize
      },
      metadata: metadata
    };
  }

  $: if (isCodeView) {
    const currentHash = getBlocksHash();
    if (currentHash !== lastBlocksHash && lastBlocksHash !== "") {
      lastBlocksHash = currentHash;
      debounceCodeUpdate();
    } else if (lastBlocksHash === "") {
      lastBlocksHash = currentHash;
      generateCodeFromAPI();
    }
  }
  $: if (isCodeView && (trainingBatchSize || trainingEpochs)) {
    debounceCodeUpdate();
  }
  $: if (isCodeView && $blocks) {
    debounceCodeUpdate();
  }
  $: if (isCodeView && $connections) {
    debounceCodeUpdate();
  }

  function handleDragOver(e) {
    e.preventDefault();
  }

  let isTraining = false;
  // 학습 시작
  async function startTraining() {
    if (isTraining) return; // 중복 클릭 방지
    // 먼저 학습 설정 모달을 띄움
    isEpochModalOpen = true;
  }

  // 학습 설정 모달에서 저장 버튼을 눌렀을 때 호출되는 함수
  async function handleEpochSaveAndStartTraining(event) {
    trainingEpochs = event.detail.epochs;
    trainingBatchSize = event.detail.batchSize;
    trainingOptimizer = event.detail.compile.optimizer.type;
    trainingLearningRate = event.detail.compile.optimizer.learning_rate;
    trainingLoss = event.detail.compile.loss;
    isEpochModalOpen = false;
    // 설정 저장 후 실제 학습 시작
    await startActualTraining();
  }

  // 실제 학습 시작 함수
  async function startActualTraining() {
    isTraining = true;
    try {
      checkInputOutputCount();
      if (errorConfiguration?.type === "input_output_count") {
        isTraining = false;
        // 에러가 있으면 학습 진행하지 않음
        return;
      }
      errorMessages = [];
      // clearErrorHighlights(); // 오류 표시와 구성 정보 모두 초기화 (제거)

      // 1. 전체 데이터(metadata 포함해서) 생성
      const fullProjectData = generateTrainingJSON();
      if (!fullProjectData) {
        showResultModal = false;
        isTraining = false;
        return;
      }

      // 1.5. 서버에 요청 전에에 차원 등 오류를 미리 체크
      let errors;
      try {
        errors = await checkProjectErrors();
      } catch (e) {
        console.debug("[DEBUG] checkProjectErrors 예외 발생", e);
        isTraining = false;
        return;
      }
      if (errors && errors.length > 0) {
        errorMessages = errors.map((err) => {
          if (typeof err === "string") return err;
          if (typeof err === "object" && err !== null) {
            const errType = (err.type || "").toLowerCase();
            const blockId = err.block_id !== undefined ? err.block_id : "Unknown";
            if (errType === "dimensionerror" && err.data) {
              return `블록 #${blockId} 블록아이디 오류: 출력 블록 [${err.data.output_tensor}] => 입력 블록 [${err.data.input_tensor}] 불일치`;
            }
            if (err.message)
              return `블록 #${blockId} 오류: ${err.message.replace(/\n/g, " ").trim()}`;
            if (err.type) return `블록 #${blockId} 오류: ${err.type}`;
            return `블록 #${blockId} 오류: ${JSON.stringify(err)}`;
          }
          return String(err);
        });
        // 에러가 있는 블록 ID들을 반드시 세팅 (새로운 ID를 원래 블록 ID로 변환)
        const orderResult = getTopologicalOrder();
        errorBlockIds = new Set();

        errors
          .filter((err) => typeof err === "object" && err !== null && err.block_id)
          .forEach((err) => {
            // 새로운 ID를 원래 블록 ID로 역변환
            if (orderResult.oldIdToNewIdMap) {
              for (const [oldId, newId] of orderResult.oldIdToNewIdMap.entries()) {
                if (newId === err.block_id) {
                  errorBlockIds.add(oldId);
                  break;
                }
              }
            }
          });
        showResultModal = false;
        isTraining = false;
        return;
      }

      //블록 다시깔면 에러아이콘 지워야하니까 블록 그리기 전에 지워줌
      clearErrorHighlights();

      // 정상 블록 구성 + 서버 오류 없음 -> 모달을 바로 띄운다
      showResultModal = true;

      // 2. 학습에 불필요한 metadata는 제외하고 복사본을 만듭니다.
      const trainingData = { ...fullProjectData };
      delete trainingData.metadata;

      // 3. 웹소켓으로 trainingData를 전송
      liveTrainingData = {
        status: "connecting",
        message: "서버에 연결 중입니다...",
        epochs: [],
        loss: [],
        acc: [],
        val_loss: [],
        val_acc: [],
        epoch_time: [],
        total_time: null,
        isComplete: false,
        total_epochs: trainingEpochs,
        optimizer: {
          type: trainingOptimizer,
          learningRate: trainingLearningRate
        },
        trainingLoss: trainingLoss,
        metrics: ["accuracy"],
        trainingBatchSize: trainingBatchSize
      };

      try {
        if (
          socket &&
          (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)
        ) {
          // 이미 연결 중이면 재연결하지 않음
          isTraining = false;
          return;
        }
        await connectWebSocket();
      } catch (error) {
        console.log("[DEBUG] WebSocket 연결 실패:", error);
        isTraining = false;
      }

      if (socket && socket.readyState === WebSocket.OPEN) {
        try {
          const initPacket = { id: "Init", code_lang: "keras", project: trainingData };
          console.log("[DEBUG] 초기화 패킷:", JSON.stringify(initPacket, null, 2));
          socket.send(JSON.stringify(initPacket));
          apiResponse = "블록 데이터 전송됨 - 학습 시작 요청 전송";
        } catch (error) {
          console.log("[DEBUG] 블록 데이터 전송 실패:", error);
        }
      } else {
        console.log("[DEBUG] WebSocket이 OPEN 상태가 아님", socket?.readyState);
      }
    } finally {
      // 학습이 끝나면(모달 닫힘 등) isTraining을 false로 돌려야 함
      // 이 처리는 handleWebSocketMessage의 EndAck, RuntimeErrorAck 등에서 해줘야 함
    }
  }

  function connectWebSocket() {
    return new Promise((resolve, reject) => {
      if (!browser) return reject(new Error("WebSocket은 브라우저 환경에서만 사용 가능합니다."));
      if (socket && socket.readyState === WebSocket.OPEN) return resolve();
      if (socket) {
        socket.onclose = null;
        if (socket.readyState !== WebSocket.CLOSED) socket.close(1000, "새로운 연결 요청");
      }
      socket = new WebSocket(WS_URL);
      socket.onopen = () => {
        isConnected = true;
        apiResponse = "서버 연결 성공.";
        resolve();
      };
      socket.onmessage = (event) => {
        try {
          handleWebSocketMessage(JSON.parse(event.data)); //진행, 완료, 에러메세지 처리
        } catch (e) {
          console.error("수신된 데이터 파싱 실패", e);

          const msg = "수신된 데이터 파싱 실패";
          if (liveTrainingData)
            liveTrainingData = { ...liveTrainingData, status: "error", message: msg };
          apiResponse = "메시지 파싱 오류";
          errorMessages = [...errorMessages, msg];
          showResultModal = false;
          if (socket?.readyState === WebSocket.OPEN) socket.close(3000, "Invalid Data");
        }
      };
      socket.onclose = (event) => {
        console.log("학습 웹소켓 종료:", event);

        isConnected = false;
        runId = null;
        summary = null;
        detailed_summary = null;
        apiResponse = `학습을 재시작해주세요. `;
        if (
          event.code !== 1000 &&
          liveTrainingData &&
          liveTrainingData.status !== "complete" &&
          liveTrainingData.status !== "error"
        ) {
          const msg = `서버 연결이 비정상적으로 끊어졌습니다.`;
          liveTrainingData = { ...liveTrainingData, status: "error", message: msg };
          errorMessages = [...errorMessages, msg];
          // showResultModal = false; // 에러 발생시 결과창은 유지하지 않음
        }

        if (event.code !== 1000 && liveTrainingData.testStatus !== "complete") {
          liveTrainingData = { ...liveTrainingData, testStatus: "error" };
        }
      };
      socket.onerror = (err) => {
        console.error("WebSocket error:", err);
        apiResponse = "연결 오류 발생.";
        // showResultModal = false; // 에러 발생시 결과창은 유지하지 않음
        reject(err);
      };
    });
  }

  function optimizeAndCleanData(rawData, prevData, isComplete) {
    const total_epochs_batches = rawData.total_batches * rawData.total_epochs;
    const raw_loss = rawData.loss[rawData.epoch - 1];
    const raw_val_loss = rawData.val_loss.filter((v) => v).pop();
    const raw_acc = rawData.acc[rawData.epoch - 1];
    const raw_val_acc = rawData.val_acc.filter((v) => v).pop();

    let loss = [...prevData.loss];
    let val_loss = [...prevData.val_loss];
    let acc = [...prevData.acc];
    let val_acc = [...prevData.val_acc];

    if (rawData.batch > 0) {
      if (loss.length < 1) {
        loss = Array(rawData.total_epochs_batches);
        val_loss = Array(rawData.total_epochs_batches);

        acc = Array(rawData.total_epochs_batches);
        val_acc = Array(rawData.total_epochs_batches);
      }

      const idx = rawData.total_batches * (rawData.epoch - 1) + rawData.batch - 1;

      loss[idx] = raw_loss;
      acc[idx] = raw_acc;
    } else {
      const idx = rawData.total_batches * rawData.epoch + Math.max(0, rawData.batch) - 1;

      val_loss[idx] = raw_val_loss;
      val_acc[idx] = raw_val_acc;
    }

    if (!isComplete) {
      return {
        epoch: rawData.epoch,
        total_epoch: rawData.total_epochs,
        total_batches: rawData.total_batches,
        total_epochs_batches,

        loss,
        val_loss,
        acc,
        val_acc
      };
    } else {
      return {};
    }
  }

  function handleWebSocketMessage(data) {
    if (!liveTrainingData && data.id !== "RuntimeErrorAck" && data.id !== "BlockErrorAck") return;

    switch (data.id) {
      case "InitAck":
        runId = data.run_id;
        summary = data.summary;
        detailed_summary = data.detailed_summary;
        apiResponse = `✅ 학습 초기화 완료`;
        liveTrainingData = {
          ...liveTrainingData,
          summary: data.summary,
          detailed_summary: data.detailed_summary,
          status: "training",
          message: "학습 연결이 시작되었습니다."
        };
        showResultModal = true;
        break;
      case "ProgressAck":
      case "EndAck": {
        const isComplete = data.id === "EndAck";

        const cleanedData = optimizeAndCleanData(data, liveTrainingData, isComplete);
        liveTrainingData = {
          ...liveTrainingData,
          status: isComplete ? "complete" : "training",
          message: isComplete ? "학습이 성공적으로 완료되었습니다." : `학습 진행 중...`,
          isComplete,
          total_time: isComplete ? data.duration : null,
          ...cleanedData
        };
        apiResponse = isComplete ? "🎉 학습 완료!" : `📊 에포크 ${cleanedData.epoch} 완료.`;

        if (isComplete && socket?.readyState === WebSocket.OPEN) {
          isTraining = false;

          // 모델 구조 정보 추가 (연결 순서대로)
          const sortedBlocks = getBlocksInOrder();

          const trainingDataWithModel = {
            ...liveTrainingData,
            model_summary: {
              layers: sortedBlocks.map((block) => ({
                name: block.title || block.type,
                type: block.apiData?.type || block.type,
                config: block.apiData?.options || {}
              })),
              total_params: sortedBlocks.length
            }
          };
          saveTrainingLog(trainingDataWithModel);

          // 테스트 시작
          liveTrainingData = {
            ...liveTrainingData,
            testStatus: "progress"
          };

          setTimeout(() => {
            const testInitPacket = { id: "TestInit" };
            socket.send(JSON.stringify(testInitPacket));
          }, 8_000);
        }
        break;
      }
      case "TestProgressAck":
        console.log("Test Progress Ack:", data);

        liveTrainingData = {
          ...liveTrainingData,
          testStatus: "complete",
          testImages: data.images
        };

        socket.close(1000, "Training test completed.");

        break;
      case "RuntimeErrorAck":
        //콘솔에서 런타임에러 떴을때 확인하려면 아래 주석 해제!!
        //console.log("런타임 에러패킷:", data.message);
        const runtimeErrorMsg = data.message || "알 수 없는 런타임 오류가 발생했습니다.";
        apiResponse = `❌ 런타임 오류 발생`;
        if (liveTrainingData)
          liveTrainingData = { ...liveTrainingData, status: "error", message: runtimeErrorMsg };
        errorMessages = [...errorMessages, runtimeErrorMsg];
        // 추가: codeErrors에도 서버 런타임 에러 메시지 push
        codeErrors = [...codeErrors, { message: runtimeErrorMsg }];

        // 런타임 오류 모달 표시
        runtimeErrorMessage = runtimeErrorMsg;
        showRuntimeErrorModal = true;

        showResultModal = false;
        isTraining = false;
        if (socket?.readyState === WebSocket.OPEN) socket.close(1000, "Runtime error");
        // 런타임 오류 발생 시에도 로그 저장
        if (liveTrainingData) {
          const sortedBlocks = getBlocksInOrder();

          const trainingDataWithModel = {
            ...liveTrainingData,
            isComplete: false,
            model_summary: {
              layers: sortedBlocks.map((block) => ({
                name: block.title || block.type,
                type: block.apiData?.type || block.type,
                config: block.apiData?.options || {}
              })),
              total_params: sortedBlocks.length
            }
          };
          saveTrainingLog(trainingDataWithModel);
        }
        break;
      case "BlockErrorAck": {
        // 런타임 오류 모달 표시
        runtimeErrorMessage = "레이어 구성이 잘못되었습니다";
        showRuntimeErrorModal = true;

        if (data.errors && Array.isArray(data.errors)) {
          // 오류가 있는 블록 ID들을 수집
          errorBlockIds = new Set();
          const orderResult = getTopologicalOrder();

          const formatted = data.errors.map((err) => {
            // 새로운 ID를 원래 블록 ID로 역변환
            if (err.block_id && orderResult.oldIdToNewIdMap) {
              for (const [oldId, newId] of orderResult.oldIdToNewIdMap.entries()) {
                if (newId === err.block_id) {
                  errorBlockIds.add(oldId);
                  break;
                }
              }
            }

            // 새로운 ID를 원래 블록 ID로 역변환
            if (err.block_id && orderResult.oldIdToNewIdMap) {
              for (const [oldId, newId] of orderResult.oldIdToNewIdMap.entries()) {
                if (newId === err.block_id) {
                  errorBlockIds.add(oldId);
                  break;
                }
              }
            }

            const errType = (err.type || "").toLowerCase();
            if ((errType === "dimensionerror" || errType === "dimension") && err.data) {
              return `블록 #${err.block_id} 입력/출력 차원 불일치: (출력 ${err.data.output_tensor}, 입력 ${err.data.input_tensor})`;
            }
            return `블록 #${err.block_id} 오류: ${err.message || err.type}`;
          });

          // 오류 발생 시, 블록 구성 저장
          errorConfiguration = {
            hash: getCurrentConfigurationHash(),
            timeStamp: Date.now()
          };

          errorMessages = [...errorMessages, ...formatted];
          // 추가: codeErrors에도 서버 블록 에러 메시지 push
          codeErrors = [
            ...codeErrors,
            ...data.errors.map((e) => ({ message: e.message || e.type }))
          ];
        } else {
          errorMessages = [...errorMessages, "블록 구성 오류가 감지되었습니다."];
          codeErrors = [...codeErrors, { message: "블록 구성 오류가 감지되었습니다." }];
        }
        apiResponse = "❌ 블록 구성 오류 발생!";
        showResultModal = false;
        isTraining = false;
        if (socket?.readyState === WebSocket.OPEN) socket.close(4000, "Block error");
        // 블록 오류 발생 시에도 로그 저장
        if (liveTrainingData) {
          const sortedBlocks = getBlocksInOrder();

          const trainingDataWithModel = {
            ...liveTrainingData,
            isComplete: false,
            model_summary: {
              layers: sortedBlocks.map((block) => ({
                name: block.title || block.type,
                type: block.apiData?.type || block.type,
                config: block.apiData?.options || {}
              })),
              total_params: sortedBlocks.length
            }
          };
          saveTrainingLog(trainingDataWithModel);
        }
        break;
      }
      default:
        apiResponse = `❓ 알 수 없는 메시지: ${data.id}`;
    }
  }

  function handleModalClose() {
    showResultModal = false;
    liveTrainingData = null;
    isTraining = false;
    // 오류 상태 초기화 추가
    clearErrorHighlights();

    if (
      socket &&
      (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)
    ) {
      socket.close(1000, "User closed modal");
    }

    // ResultModal이 닫히면 LogListModal을 다시 열기
    if (showLogListModal) {
      showLogListModal = true;
    }
  }

  function handleLogListClose() {
    showLogListModal = false;
  }

  function handleLogSelect(event) {
    const { log } = event.detail;

    showLogListModal = false;

    // 저장된 데이터를 ResultModal에서 사용할 수 있는 형태로 변환
    const resultData = {
      ...log.data,
      isLog: true,
      status: log.status === "completed" ? "complete" : "error",
      message:
        log.status === "completed"
          ? "학습이 성공적으로 완료되었습니다."
          : "학습 중 오류가 발생했습니다.",
      isComplete: log.status === "completed",
      total_time: log.totalTime,
      epochs: log.data.epochs || log.epochs || [],
      total_epochs: log.data.total_epochs || log.totalEpochs || 0,
      // 그래프 데이터가 확실히 포함되도록 보장
      loss: log.data.loss || [],
      acc: log.data.acc || [],
      val_loss: log.data.val_loss || [],
      val_acc: log.data.val_acc || [],
      epoch_time: log.data.epoch_time || [],
      isOptimized: log.isOptimized || false // 최적화 상태 추가
    };

    liveTrainingData = resultData;
    showResultModal = true;
  }

  // 블록들을 연결 순서대로 정렬하는 함수
  function getBlocksInOrder() {
    const allBlocks = get(blocks);
    const allConnections = get(connections);

    if (allBlocks.length === 0) return [];

    // 시작 블록 찾기 (입력이 없는 블록)
    const startBlocks = allBlocks.filter((block) => {
      return !allConnections.some((conn) => conn.to === block.id);
    });

    if (startBlocks.length === 0) {
      // 시작 블록이 없으면 첫 번째 블록을 시작으로
      return allBlocks;
    }

    const orderedBlocks = [];
    const visited = new Set();

    // 각 시작 블록에서부터 순회
    for (const startBlock of startBlocks) {
      let currentBlock = startBlock;

      while (currentBlock && !visited.has(currentBlock.id)) {
        visited.add(currentBlock.id);
        orderedBlocks.push(currentBlock);

        // 다음 블록 찾기
        const nextConnection = allConnections.find((conn) => conn.from === currentBlock.id);
        if (nextConnection) {
          currentBlock = allBlocks.find((block) => block.id === nextConnection.to);
        } else {
          currentBlock = null;
        }
      }
    }

    // 방문하지 않은 블록들 추가
    allBlocks.forEach((block) => {
      if (!visited.has(block.id)) {
        orderedBlocks.push(block);
      }
    });

    return orderedBlocks;
  }

  // 데이터셋 이름을 가져오는 함수 추가
  function getDatasetName() {
    const allBlocks = get(blocks);

    // 데이터셋 타입의 블록 찾기 (첫 번째 데이터셋 블록)
    const datasetBlock = allBlocks.find(
      (block) => block.apiData?.type === "dataset" || block.apiData?.type === "custom_dataset"
    );

    if (datasetBlock) {
      // 데이터셋 블록의 제목 반환
      return datasetBlock.title || "Unknown Dataset";
    }

    // 데이터셋 블록이 없으면 프로젝트 이름 사용
    return currentProjectName || "무제 프로젝트";
  }

  // 학습 완료 시 로그 저장
  function saveTrainingLog(data) {
    if (!authUser?.email) return;

    try {
      // total_time을 초 단위로 변환 (밀리초인 경우)
      let totalTimeSeconds = data.total_time;
      if (totalTimeSeconds && totalTimeSeconds > 1000) {
        totalTimeSeconds = totalTimeSeconds / 1000;
      }

      // 데이터셋 이름을 가져와서 로그 이름 생성
      const datasetName = getDatasetName();
      const logName = `${datasetName} 학습 로그`;

      // 최적화 상태 확인 - 최적화된 블록이 있고 설정이 변경되지 않았는지 체크
      const isOptimized = optimizedBlockIds.size > 0;

      const logEntry = {
        id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        summary: summary,
        detailed_summary: detailed_summary,
        timestamp: new Date().toISOString(),
        projectName: logName, // 프로젝트 이름 대신 데이터셋 기반 로그 이름 사용
        status: data.isComplete ? "completed" : "failed",
        totalTime: totalTimeSeconds,
        epochs: data.epochs || [],
        totalEpochs: data.total_epochs || 0,
        isOptimized: isOptimized, // 최적화 상태 추가
        data: {
          ...data,
          epochs: data.epochs || [],
          loss: data.loss || [],
          acc: data.acc || [],
          val_loss: data.val_loss || [],
          val_acc: data.val_acc || [],
          epoch_time: data.epoch_time || [],
          total_time: totalTimeSeconds,
          isComplete: data.isComplete,
          status: data.status,
          message: data.message,
          model_summary: data.model_summary || null
        }
      };

      // 프로젝트 ID가 없으면 고정된 임시 ID 사용
      const projectId = currentProjectId || "temp_project";
      const key = `training_logs_${authUser.email}_${projectId}`;

      const existingLogs = localStorage.getItem(key);
      let logs = existingLogs ? JSON.parse(existingLogs) : [];

      // 최대 50개까지만 저장
      logs.unshift(logEntry);
      if (logs.length > 50) {
        logs = logs.slice(0, 50);
      }

      localStorage.setItem(key, JSON.stringify(logs));
    } catch (error) {
      console.error("로그 저장 실패:", error);
    }
  }

  onDestroy(() => {
    if (browser) {
      window.removeEventListener("keydown", keydownHandler);
      window.removeEventListener("online", handleNetworkChange);
      window.removeEventListener("offline", handleNetworkChange);
    }

    if (
      socket &&
      (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)
    ) {
      socket.onclose = null;
      socket.close(1000, "Component destroyed");
    }

    // 최적화 관련 리소스 정리
    if (optimizeConnectionCheckInterval) {
      clearInterval(optimizeConnectionCheckInterval);
      optimizeConnectionCheckInterval = null;
    }

    if (optimizeSocket) {
      optimizeSocket.close();
      optimizeSocket = null;
    }
  });

  function getBlocksHash() {
    const allBlocks = get(blocks);
    const allConnections = get(connections);

    const blockData = {
      blocks: allBlocks.map((b) => ({
        id: b.id,
        type: b.apiData?.type,
        options: b.apiData?.options ? JSON.parse(JSON.stringify(b.apiData.options)) : null,
        x: Math.round(b.x),
        y: Math.round(b.y),
        parameterChild: b.parameterChild,
        apiDataString: b.apiData ? JSON.stringify(b.apiData) : null
      })),
      connections: allConnections.map((c) => ({
        from: c.from,
        to: c.to,
        id: c.id
      })),
      trainingConfig: {
        epochs: trainingEpochs,
        batchSize: trainingBatchSize
      }
    };
    return JSON.stringify(blockData);
  }

  let updateCodeTimeout = null;
  function debounceCodeUpdate() {
    if (updateCodeTimeout) {
      clearTimeout(updateCodeTimeout);
    }
    updateCodeTimeout = setTimeout(() => {
      if (isCodeView && !isLoadingCode) {
        generateCodeFromAPI();
      }
    }, 300);
  }

  // 클라이언트 내에 코드보기 기능 오류 체크
  //지금 깔린 블록의 오류를 서버한테 요청하고 검사함
  // 코드 생성 전에, 학습전에 오류 체크 함
  async function checkProjectErrors() {
    const projectData = generateTrainingJSON(false);
    if (!projectData) {
      generatedCode = "# 데이터셋 블록과 연결된 블록이 없습니다.";
      isLoadingCode = false;
      return [];
    }

    // 연결이 없는 상태(또는 블록만 있는 상태)에서는 서버 요청을 하지 않음
    if (
      !projectData.inputs ||
      projectData.inputs.length === 0 ||
      !projectData.layers ||
      projectData.layers.length === 0
    ) {
      // 블록 연결이 없을 때는 에러 체크를 하지 않음.
      return [];
    }

    // --- 핵심 수정: 에러 체크 요청 시에도 metadata를 제거합니다. ---
    const errorCheckData = { ...projectData };
    delete errorCheckData.metadata;
    // --------------------------------------------------------

    try {
      // 디버깅: 서버로 전송되는 데이터 확인
      console.log(
        "[DEBUG] Error check request data:",
        JSON.stringify({ code_lang: "keras", project: errorCheckData }, null, 2)
      );

      const response = await fetch(ERROR_PYTHON_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // 수정된 errorCheckData를 전송합니다.
        body: JSON.stringify({ code_lang: "keras", project: errorCheckData })
      });

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

      const result = await response.json();

      return result.errors || [];
    } catch (err) {
      console.error("Error checking project:", err);
      //toast.error("프로젝트 오류를 확인할 때, 알 수 없는 오류가 발생했습니다!");
      return [`에러 체크 실패: ${err.message}`];
    }
  }

  // 에러 체크 후 코드 생성하는 부분을 수정

  async function generateCodeFromAPI() {
    if (isLoadingCode) return;
    isLoadingCode = true;
    codeErrors = [];

    try {
      // 데이터셋 블록 연결 확인
      const orderResult = getTopologicalOrder();
      if (orderResult.error) {
        generatedCode = `# ${orderResult.error}`;
        isLoadingCode = false;
        return;
      }

      // 연결된 블록이 있는지 확인 (데이터셋 포함 최소 2개 이상)
      if (orderResult.sortedBlocks.length < 2) {
        generatedCode =
          "# 테이터셋 블록과 연결된 블록이 없습니다. \n# 데이터셋 블록에 레이어를 연결해주세요.";
        isLoadingCode = false;
        return;
      }

      const projectData = generateTrainingJSON(false);
      if (!projectData) {
        generatedCode = "# 데이터셋 블록과 연결된 블록이 없습니다.";
        isLoadingCode = false;
        return;
      }

      // 코드 생성 요청 시에도 metadata를 제거
      const codeRequestData = { ...projectData };
      delete codeRequestData.metadata;

      // 코드보기때 실제로 서버한테 어떤 데이터가 가는지 궁금하면 주석을 해제하세용
      //if (typeof window !== "undefined" && window.console) {
      //  window.console.log(
      //   "[코드생성] 서버로 전달되는 projectData:",
      //    JSON.stringify(codeRequestData, null, 2)
      //  );
      //}

      if (!codeRequestData.fit) codeRequestData.fit = {};
      codeRequestData.fit.epochs = trainingEpochs;
      codeRequestData.fit.batch_size = trainingBatchSize;

      // API 요청 전 재확인: inputs와 layers가 모두 존재하는지...
      if (
        !codeRequestData.inputs ||
        codeRequestData.inputs.length === 0 ||
        !codeRequestData.layers ||
        codeRequestData.layers.length === 0
      ) {
        generatedCode =
          "# 테이터셋 블록과 연결된 블록이 없습니다. \n# 데이터셋 블록에 레이어를 연결해주세요.";
        isLoadingCode = false;
        return;
      }

      // 코드 생성 API 호출
      const response = await fetch(CODE_PYTHON_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code_lang: "keras", project: codeRequestData })
      });

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const result = await response.json();

      if (result.code) {
        generatedCode = result.code;

        // --- 블록별 라인 매핑 생성 ---
        // block_id 주석이 # block_id:123 형태로 각 블록 코드 앞에 삽입되어 있다고 가정
        const blockLineMap = {};
        const codeLines = generatedCode.split("\n");
        let currentBlockId = null;
        for (let i = 0; i < codeLines.length; i++) {
          const match = codeLines[i].match(/#\s*block_id:(\d+)/);
          if (match) {
            currentBlockId = parseInt(match[1], 10);
            blockLineMap[currentBlockId] = { start: i + 1, end: i + 1 };
          } else if (currentBlockId) {
            blockLineMap[currentBlockId].end = i + 1;
          }
        }
        // ---

        // 코드 생성 후 에러 체크하여 에러 라인 표시
        const errors = await checkProjectErrors();
        if (errors.length > 0) {
          // codeErrors를 객체 배열로 저장 (line, message 등)
          codeErrors = errors.map((err) => {
            if (typeof err === "string") return { message: err };
            if (typeof err === "object" && err !== null) {
              const errType = (err.type || "").toLowerCase();
              const blockId = err.block_id !== undefined ? err.block_id : "Unknown";
              let msg = "";
              // 서버에서 받은 에러 메시지를 그대로 표시
              if (errType === "dimensionerror" && err.data && err.message) {
                msg = err.message;
              } else if (err.message) {
                msg = `블록 #${blockId} 오류: ${err.message.replace(/\n/g, " ").trim()}`;
              } else if (err.type) {
                msg = `블록 #${blockId} 오류: ${err.type}`;
              } else {
                msg = `블록 #${blockId} 오류: ${JSON.stringify(err)}`;
              }
              return {
                ...err,
                message: msg,
                line: err.line
              };
            }
            return { message: String(err) };
          });
        }
      } else {
        throw new Error(
          result.message || `코드 생성에 실패했습니다.\n API 응답: ${JSON.stringify(result)}`
        );
      }
    } catch (error) {
      console.error("Code generation failed:", error);
      generatedCode = `# 코드 생성에 실패했습니다!`;
      codeErrors = [error.message];
    }
    isLoadingCode = false;
  }

  async function refreshCode() {
    lastBlocksHash = "";
    await generateCodeFromAPI();
  }

  function handleSplitterMouseDown(e) {
    isDraggingSplitter = true;
    splitterStartX = e.clientX;
    splitterStartPosition = splitterPosition;
    document.addEventListener("mousemove", handleSplitterMouseMove);
    document.addEventListener("mouseup", handleSplitterMouseUp);
    document.body.style.cursor = "col-resize";
    e.preventDefault();
  }

  function handleSplitterMouseMove(e) {
    if (!isDraggingSplitter) return;
    const containerWidth = window.innerWidth;
    const deltaX = e.clientX - splitterStartX;
    const deltaPercent = (deltaX / containerWidth) * 100;
    let newPosition = splitterStartPosition + deltaPercent;
    newPosition = Math.max(20, Math.min(90, newPosition));
    splitterPosition = newPosition;

    isCodeView = newPosition < 90;

    updateToolbarLayout();
  }

  function handleSplitterMouseUp() {
    isDraggingSplitter = false;
    document.removeEventListener("mousemove", handleSplitterMouseMove);
    document.removeEventListener("mouseup", handleSplitterMouseUp);
    document.body.style.cursor = "";
  }

  function closeCodeView() {
    isCodeView = false;
  }

  async function copyCodeSplitter() {
    try {
      // 클립보드 API 시도
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(generatedCode);
        alert("코드가 클립보드에 복사되었습니다!");
      } else {
        // 대체 방법
        const textArea = document.createElement("textarea");
        textArea.value = generatedCode;
        textArea.style.position = "fixed";
        textArea.style.left = "-9999px";
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
        alert("코드가 클립보드에 복사되었습니다!");
      }
    } catch (error) {
      // 모든 방법 실패시 대체
      const textArea = document.createElement("textarea");
      textArea.value = generatedCode;
      textArea.style.position = "fixed";
      textArea.style.left = "-9999px";
      document.body.appendChild(textArea);
      textArea.select();

      try {
        document.execCommand("copy");
        document.body.removeChild(textArea);
        alert("코드가 클립보드에 복사되었습니다!");
      } catch (fallbackError) {
        document.body.removeChild(textArea);
        alert("복사에 실패했습니다. 수동으로 코드를 복사해주세요.");
        console.error("복사 실패:", error, fallbackError);
      }
    }
  }

  async function downloadCodeSplitter() {
    try {
      const dateTime = new Date();
      const timeStamp = dateTime.toISOString().slice(0, 19).replace(/[:-]/g, "").replace("T", "_");

      // 프로젝트 내에서 다운로드하는 경우와 그 외의 경우를 구분
      let fileName;
      if (currentProjectId && currentProjectName) {
        // 프로젝트 내에서 다운로드: 프로젝트명_현재날짜.py
        const projectName = currentProjectName.replace(/[^a-zA-Z0-9가-힣ㄱ-ㅎㅏ-ㅣ\s]/g, ""); // 특수문자 제거 (한글, 자음/모음, 영문, 숫자, 공백만 유지)
        fileName = `${projectName}_${timeStamp}.py`;
      } else {
        // 그 외의 경우: 기존 파일명 사용
        fileName = `python model code_${timeStamp}.py`;
      }

      const blob = new Blob([generatedCode], { type: "text/plain; charset=UTF-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error(`파일 다운로드 실패: ${error}`);
    }
  }

  function handleCanvasMouseDown(e) {
    const clickedBlockWrapper = e.target.closest(".block-wrapper");

    // 1. 좌클릭(블록 위): 블록(그룹) 이동
    if (e.button === 0 && clickedBlockWrapper) {
      // Always cast to integer
      const blockId = Number(clickedBlockWrapper.dataset.blockId);
      if ($selectedBlocks.has(blockId)) {
        isMovingSelectedGroup = true;
        const rect = e.currentTarget.getBoundingClientRect();
        const scale = $canvasView.zoom;
        selectedBlockMoveStartPos = {
          x: (e.clientX - rect.left - $canvasView.x) / scale,
          y: (e.clientY - rect.top - $canvasView.y) / scale
        };
        blockOriginalPositions.clear();
        for (const id of $selectedBlocks) {
          const block = get(blocks).find((b) => b.id === id);
          if (block) blockOriginalPositions.set(id, { x: block.x, y: block.y });
        }

        window.addEventListener("mousemove", handleMoveSelectedBlocks);
        window.addEventListener("mouseup", handleMoveSelectedBlocksEnd);
        return;
      }
    }

    // 2. 좌클릭(빈 공간): 영역 선택(드래그 박스)
    if (e.button === 0 && !clickedBlockWrapper) {
      isSelecting = true;
      selectedBlocks.set(new Set());
      const rect = e.currentTarget.getBoundingClientRect();
      selectionStartPos = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      selectionRect = { x: selectionStartPos.x, y: selectionStartPos.y, width: 0, height: 0 };
      window.addEventListener("mousemove", handleSelectionMove);
      window.addEventListener("mouseup", handleSelectionEnd);
      return;
    }

    // 3. 우클릭(어디서든): 화면 패닝(이동)
    if (e.button === 2) {
      isPanning = true;
      panStart = { x: e.clientX, y: e.clientY };
      viewStart = { x: $canvasView.x, y: $canvasView.y };
      window.addEventListener("mousemove", handleCanvasMouseMove);
      window.addEventListener("mouseup", handleCanvasMouseUp);
      // 우클릭 패닝 시에는 블록 선택 해제 X (원래대로 두거나 필요시 추가)
      return;
    }
  }

  function handleMoveSelectedBlocks(e) {
    if (!isMovingSelectedGroup) return;
    const rect = document.getElementById("canvas-container").getBoundingClientRect();
    const scale = $canvasView.zoom;
    const currentMouseX = (e.clientX - rect.left - $canvasView.x) / scale;
    const currentMouseY = (e.clientY - rect.top - $canvasView.y) / scale;
    const dx = currentMouseX - selectedBlockMoveStartPos.x;
    const dy = currentMouseY - selectedBlockMoveStartPos.y;
    blocks.update((currentBlocks) =>
      currentBlocks.map((block) => {
        if ($selectedBlocks.has(block.id)) {
          const originalPos = blockOriginalPositions.get(block.id);
          if (originalPos) return { ...block, x: originalPos.x + dx, y: originalPos.y + dy };
        }
        return block;
      })
    );
  }

  function handleMoveSelectedBlocksEnd() {
    isMovingSelectedGroup = false;
    window.removeEventListener("mousemove", handleMoveSelectedBlocks);
    window.removeEventListener("mouseup", handleMoveSelectedBlocksEnd);

    // 블록 이동이 끝나면 상태 저장 (원본 위치와 다른 경우에만)
    const hasMoved = Array.from(blockOriginalPositions.entries()).some(([blockId, originalPos]) => {
      const currentBlock = get(blocks).find((b) => b.id === blockId);
      return currentBlock && (currentBlock.x !== originalPos.x || currentBlock.y !== originalPos.y);
    });

    if (hasMoved) {
      saveCanvasState("move_blocks");
    }

    blockOriginalPositions.clear();

    // 블록 이동이 끝나면 구성 변경 체크하여 에러 표시 초기화
    checkAndClearErrorsOnConfigChange();
  }

  function handleWheel(e) {
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    const prevZoom = $canvasView.zoom;
    let newZoom = prevZoom * (e.deltaY > 0 ? 0.9 : 1.1);
    newZoom = Math.max(0.1, Math.min(3, newZoom));
    const wx = (mouseX - $canvasView.x) / prevZoom;
    const wy = (mouseY - $canvasView.y) / prevZoom;
    const newX = mouseX - wx * newZoom;
    const newY = mouseY - wy * newZoom;
    canvasView.update((v) => ({ ...v, zoom: newZoom, x: newX, y: newY }));
  }

  function zoomIn() {
    const container = document.getElementById("canvas-container");
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const mouseX = rect.width / 2;
    const mouseY = rect.height / 2;
    const prevZoom = $canvasView.zoom;
    let newZoom = prevZoom * 1.1;
    newZoom = Math.max(0.1, Math.min(3, newZoom));
    const wx = (mouseX - $canvasView.x) / prevZoom;
    const wy = (mouseY - $canvasView.y) / prevZoom;
    const newX = mouseX - wx * newZoom;
    const newY = mouseY - wy * newZoom;
    canvasView.update((v) => ({ ...v, zoom: newZoom, x: newX, y: newY }));
  }

  function zoomOut() {
    const container = document.getElementById("canvas-container");
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const mouseX = rect.width / 2;
    const mouseY = rect.height / 2;
    const prevZoom = $canvasView.zoom;
    let newZoom = prevZoom * 0.9;
    newZoom = Math.max(0.1, Math.min(3, newZoom));
    const wx = (mouseX - $canvasView.x) / prevZoom;
    const wy = (mouseY - $canvasView.y) / prevZoom;
    const newX = mouseX - wx * newZoom;
    const newY = mouseY - wy * newZoom;
    canvasView.update((v) => ({ ...v, zoom: newZoom, x: newX, y: newY }));
  }

  function setZoom(targetZoom) {
    const container = document.getElementById("canvas-container");
    if (!container) return;
    const newZoom = Math.max(0.1, Math.min(3, targetZoom));
    const rect = container.getBoundingClientRect();
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const prevZoom = $canvasView.zoom;
    const wx = (centerX - $canvasView.x) / prevZoom;
    const wy = (centerY - $canvasView.y) / prevZoom;
    const newX = centerX - wx * newZoom;
    const newY = centerY - wy * newZoom;
    canvasView.update((v) => ({ ...v, zoom: newZoom, x: newX, y: newY }));
  }

  function handleZoomInput(event) {
    // 숫자만 입력 가능하도록 필터링
    const value = event.target.value.replace(/[^0-9]/g, "");
    event.target.value = value;

    const numValue = parseFloat(value);
    if (!isNaN(numValue)) {
      // 0~300 범위로 제한
      const clampedValue = Math.max(0, Math.min(300, numValue));
      if (clampedValue !== numValue) {
        event.target.value = clampedValue.toString();
      }
      setZoom(clampedValue / 100);
    }
  }

  function handleZoomKeydown(event) {
    if (event.key === "Enter") {
      handleZoomInput(event);
      event.target.blur();
    }
  }

  function handleSliderChange(event) {
    const newZoom = parseFloat(event.target.value);
    setZoom(newZoom);
  }

  const SNAP_DISTANCE = 40;
  function handleStartConnection(e) {
    // 이제 핸들 위아래 둘다 연결 ㄱㄴ
    if (e.detail.direction === "input") {
      connecting = {
        toBlockId: e.detail.toBlockId,
        startPos: e.detail.startPos,
        direction: "input"
      };
    } else {
      connecting = {
        fromBlockId: e.detail.fromBlockId,
        startPos: e.detail.startPos,
        direction: "output"
      };
    }
    mousePos = { ...e.detail.startPos };
    window.addEventListener("mousemove", handleConnectionMove);
    window.addEventListener("mouseup", handleConnectionEnd);
  }

  function handleConnectionMove(e) {
    if (!connecting) return;
    const rect = document.getElementById("canvas-container").getBoundingClientRect();
    const scale = $canvasView.zoom;
    mousePos = {
      x: (e.clientX - rect.left - $canvasView.x) / scale,
      y: (e.clientY - rect.top - $canvasView.y) / scale
    };
  }

  function handleConnectionEnd(e) {
    if (!connecting) return;
    const rect = document.getElementById("canvas-container").getBoundingClientRect();
    const scale = $canvasView.zoom;
    const mouseUpPos = {
      x: (e.clientX - rect.left - $canvasView.x) / scale,
      y: (e.clientY - rect.top - $canvasView.y) / scale
    };
    let bestTarget = null;
    let minDistance = SNAP_DISTANCE / scale;
    for (const block of get(blocks)) {
      // input에서 output으로 드래그 시에는 fromBlockId를 찾는다
      if (connecting.direction === "input") {
        if (block.id === connecting.toBlockId) continue;
        const targetBlockElement = document.querySelector(
          `div[data-block-id='${block.id}'] .layer-block`
        );
        if (!targetBlockElement) continue;
        const targetWidth = targetBlockElement.offsetWidth;
        const handleX = block.x + targetWidth / 2;
        const handleY = block.y + targetBlockElement.offsetHeight;
        const distance = Math.sqrt(
          Math.pow(mouseUpPos.x - handleX, 2) + Math.pow(mouseUpPos.y - handleY, 2)
        );
        if (distance < minDistance && block.type !== "dataset") {
          minDistance = distance;
          bestTarget = block;
        }
      } else {
        // 기존 output에서 input으로 드래그
        if (block.id === connecting.fromBlockId) continue;
        const targetBlockElement = document.querySelector(
          `div[data-block-id='${block.id}'] .layer-block`
        );
        if (!targetBlockElement) continue;
        const targetWidth = targetBlockElement.offsetWidth;
        const handleX = block.x + targetWidth / 2;
        const handleY = block.y;
        const distance = Math.sqrt(
          Math.pow(mouseUpPos.x - handleX, 2) + Math.pow(mouseUpPos.y - handleY, 2)
        );
        if (distance < minDistance && block.type !== "dataset") {
          minDistance = distance;
          bestTarget = block;
        }
      }
    }
    if (bestTarget) {
      let fromBlockId, toBlockId;
      if (connecting.direction === "input") {
        fromBlockId = bestTarget.id;
        toBlockId = connecting.toBlockId;
      } else {
        fromBlockId = connecting.fromBlockId;
        toBlockId = bestTarget.id;
      }
      const exists = get(connections).some((c) => c.from === fromBlockId && c.to === toBlockId);
      if (!exists) {
        saveCanvasState("add_connection");
        connections.update((list) => [
          ...list,
          { id: `conn_${Date.now()}`, from: fromBlockId, to: toBlockId }
        ]);
        checkAndClearErrorsOnConfigChange();

        optimizedBlockIds.clear();
      }
    }
    connecting = null;
    window.removeEventListener("mousemove", handleConnectionMove);
    window.removeEventListener("mouseup", handleConnectionEnd);
  }

  function handleCanvasMouseMove(e) {
    if (!isPanning) return;
    const dx = e.clientX - panStart.x;
    const dy = e.clientY - panStart.y;
    canvasView.update((v) => ({ ...v, x: viewStart.x + dx, y: viewStart.y + dy }));
  }

  function handleCanvasMouseUp() {
    isPanning = false;
    window.removeEventListener("mousemove", handleCanvasMouseMove);
    window.removeEventListener("mouseup", handleCanvasMouseUp);
  }

  //드래그 싹
  function handleSelectionMove(e) {
    if (!isSelecting) return;
    const rect = document.getElementById("canvas-container").getBoundingClientRect();
    const currentPos = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    const newX = Math.min(selectionStartPos.x, currentPos.x);
    const newY = Math.min(selectionStartPos.y, currentPos.y);
    const newWidth = Math.abs(selectionStartPos.x - currentPos.x);
    const newHeight = Math.abs(selectionStartPos.y - currentPos.y);
    selectionRect = { x: newX, y: newY, width: newWidth, height: newHeight };
    updateSelection();
  }

  function handleSelectionEnd() {
    isSelecting = false;
    selectionRect = { x: 0, y: 0, width: 0, height: 0 };
    window.removeEventListener("mousemove", handleSelectionMove);
    window.removeEventListener("mouseup", handleSelectionEnd);
  }

  function updateSelection() {
    const scale = $canvasView.zoom;
    const viewX = $canvasView.x;
    const viewY = $canvasView.y;
    const worldSelectionRect = {
      x: (selectionRect.x - viewX) / scale,
      y: (selectionRect.y - viewY) / scale,
      width: selectionRect.width / scale,
      height: selectionRect.height / scale
    };
    const newSelectedIds = new Set();
    const allBlocks = get(blocks);
    for (const block of allBlocks) {
      const blockElement = document.querySelector(`div[data-block-id='${block.id}']`);
      if (!blockElement) continue;
      const blockWidth = blockElement.offsetWidth;
      const blockHeight = blockElement.querySelector(".layer-block").offsetHeight;
      const blockRight = block.x + blockWidth;
      const blockBottom = block.y + blockHeight;
      if (
        worldSelectionRect.x < blockRight &&
        worldSelectionRect.x + worldSelectionRect.width > block.x &&
        worldSelectionRect.y < blockBottom &&
        worldSelectionRect.y + worldSelectionRect.height > block.y
      ) {
        newSelectedIds.add(block.id); // block.id is always int
      }
    }
    selectedBlocks.set(newSelectedIds);
  }

  function clearAll() {
    showConfirmClearModal = true;
  }
  function handleConfirmClear() {
    // 전체 삭제 전 상태 저장
    saveCanvasState("clear_all");

    blocks.set([]);
    connections.set([]);
    selectedBlocks.set(new Set());
    optimizedBlockIds = new Set();
    errorBlockIds = new Set(); // 전체 삭제 시에만 오류 표시도 초기화
    clearErrorHighlights(); // 오류 표시와 구성 정보 모두 초기화
    errorMessages = [];
    copiedBlocks = []; // 캔버스 전체 삭제 시 복사 버퍼 초기화
    showConfirmClearModal = false; // 모달닫음.
  }

  async function showCode() {
    isCodeView = true;
    await generateCodeFromAPI();
  }

  function openSaveModal() {
    showSaveModal = true;
  }

  function closeSaveModal() {
    showSaveModal = false;
  }

  function showToastMessage(message, type = "success") {
    toastMessage = message;
    toastType = type;
    showToast = true;
  }

  // 저장 버튼 클릭 처리
  async function handleSaveClick() {
    if (!currentProjectId) {
      // 새 프로젝트: 저장 모달 열기
      openSaveModal();
    } else {
      // 기존 프로젝트: 바로 저장 후 토스트 표시
      await saveCurrentProject();
    }
  }

  // 툴바 겹침 방지를 위한 실시간 모니터링
  let toolbarPositionTimeout = null;
  // 블록 설정 변경 디바운스를 위한 타이머
  let optionChangeTimeout = null;
  // 복사/붙여넣기 디바운스를 위한 타이머
  //let copyPasteTimeout = null;

  // 스플리터 위치 변경 시 툴바 레이아웃 조정
  $: if (isCodeView && splitterPosition) {
    updateToolbarLayout();
  }

  function updateToolbarLayout() {
    if (toolbarPositionTimeout) {
      clearTimeout(toolbarPositionTimeout);
    }

    toolbarPositionTimeout = setTimeout(() => {
      const container = document.querySelector(".splitter-container .left-panel");
      if (container) {
        const containerWidth = container.offsetWidth;

        container.style.setProperty("--current-panel-width", `${containerWidth}px`);
        container.style.setProperty("--splitter-position", `${splitterPosition}%`);

        if (containerWidth < 700) {
          container.classList.add("toolbar-overlap-risk");
        } else {
          container.classList.remove("toolbar-overlap-risk");
        }

        if (containerWidth < 500) {
          container.classList.add("toolbar-vertical-layout");
        } else {
          container.classList.remove("toolbar-vertical-layout");
        }
      }
    }, 50);
  }

  // 현재 블록 구성의 해시를 생성하는 함수
  function getCurrentConfigurationHash() {
    const allBlocks = get(blocks);
    const allConnections = get(connections);
    // 블록 ID, 개수, 연결 정보까지 포함
    const blockIds = allBlocks.map((b) => b.id).sort();
    const blockCount = allBlocks.length;
    const connectionPairs = allConnections.map((c) => `${c.from}->${c.to}`).sort();
    const connectionCount = allConnections.length;
    return JSON.stringify({
      blockCount,
      blockIds,
      connectionCount,
      connections: connectionPairs
    });
  }

  // 블록 구성이 변경되었는지 확인하는 함수
  function hasConfigurationChanged() {
    if (!errorConfiguration) return false;

    const currentHash = getCurrentConfigurationHash();
    return currentHash !== errorConfiguration.hash;
  }

  // 오류 표시를 지우는 함수
  function clearErrorHighlights() {
    errorBlockIds = new Set();
    errorConfiguration = null;
    errorMessages = [];
  }

  // 블록 구성 변경을 감지하고 오류 표시를 해제하는 함수
  function checkAndClearErrorsOnConfigChange() {
    // 이 함수는 빠르게 실행되므로 에러 체크 상태를 즉시 해제
    if (errorBlockIds.size > 0 && hasConfigurationChanged()) {
      clearErrorHighlights();
    }
    // 구성 변경 체크는 빠르므로 입출력 체크만 완료 처리
    // 차원 체크는 실제 차원 체크 함수에서만 완료 처리
    if (!isInputOutputCheckComplete) {
      isInputOutputCheckComplete = true;
    }
    updateErrorCheckStatus();
  }

  // 연결선 추가 시 차원 에러를 체크하는 함수
  async function checkDimensionErrorsOnConnection() {
    isErrorCheckInProgress = true;
    isDimensionCheckComplete = false;

    try {
      const errors = await checkProjectErrors();
      if (errors.length > 0) {
        // 차원 에러가 있는 블록 ID들을 수집
        errorBlockIds = new Set();
        const orderResult = getTopologicalOrder();

        if (orderResult.oldIdToNewIdMap) {
          errors.forEach((err) => {
            if (err.block_id && typeof err.block_id === "number") {
              // 새로운 ID를 원래 블록 ID로 역변환
              for (const [oldId, newId] of orderResult.oldIdToNewIdMap.entries()) {
                if (newId === err.block_id) {
                  errorBlockIds.add(oldId);
                  break;
                }
              }
            }
          });
        }

        // 서버 에러를 codeErrors에 저장 (사용자 친화적인 메시지로 변환)
        console.log("[DEBUG] 서버에서 받은 원본 에러들:", errors);
        codeErrors = errors
          .map((err) => {
            if (typeof err === "string") return { message: err };
            if (typeof err === "object" && err !== null) {
              const errType = (err.type || "").toLowerCase();
              const blockId = err.block_id !== undefined ? err.block_id : "Unknown";
              let msg = "";

              // 에러 타입별 사용자 친화적인 메시지 생성
              if (errType === "dimensionerror" && err.data && err.message) {
                // 차원 에러: 서버 메시지를 정리하여 표시
                let cleanMessage = err.message
                  .replace(/\n/g, " ")
                  .replace(/Error\s*:\s*/g, "")
                  .replace(/ErrorLine:\s*\d+,?\s*/g, "")
                  .trim();

                // 차원 에러 메시지 변환
                if (
                  cleanMessage.includes("SendDim") &&
                  cleanMessage.includes("receiveDim") &&
                  cleanMessage.includes("is Different")
                ) {
                  const sendMatch = cleanMessage.match(/SendDim\[(\d+)\]/);
                  const receiveMatch = cleanMessage.match(/receiveDim\[(\d+)\]/);
                  if (sendMatch && receiveMatch) {
                    cleanMessage = `출력 차원(${sendMatch[1]})과 입력 차원(${receiveMatch[1]})이 일치하지 않습니다.`;
                  } else {
                    cleanMessage = "블록 간 차원이 일치하지 않습니다.";
                  }
                } else if (cleanMessage.includes("dimension mismatch")) {
                  cleanMessage = "차원 불일치가 발생했습니다.";
                } else if (cleanMessage.includes("shape")) {
                  cleanMessage = "텐서 형태가 맞지 않습니다.";
                }

                msg = cleanMessage;
              } else if (errType === "valueerror" && err.message) {
                // 값 에러: 서버 메시지를 정리하여 표시
                let cleanMessage = err.message
                  .replace(/\n/g, " ")
                  .replace(/Value Error\.\s*/g, "")
                  .replace(/Error\s*:\s*/g, "")
                  .replace(/ErrorLine:\s*\d+,?\s*/g, "")
                  .trim();

                // 구체적인 에러 메시지 변환
                if (
                  cleanMessage.includes("Probably the value of the layer") &&
                  cleanMessage.includes("is zero")
                ) {
                  cleanMessage = "레이어의 값이 0이거나 유효하지 않습니다.";
                } else if (cleanMessage.includes("kernel_size")) {
                  cleanMessage = "커널 크기 값이 유효하지 않습니다.";
                } else if (cleanMessage.includes("filters")) {
                  cleanMessage = "필터 개수 값이 유효하지 않습니다.";
                } else if (cleanMessage.includes("strides")) {
                  cleanMessage = "스트라이드 값이 유효하지 않습니다.";
                } else if (cleanMessage.includes("units")) {
                  cleanMessage = "유닛 개수 값이 유효하지 않습니다.";
                } else if (cleanMessage.includes("activation")) {
                  cleanMessage = "활성화 함수 값이 유효하지 않습니다.";
                } else if (cleanMessage.includes("padding")) {
                  cleanMessage = "패딩 값이 유효하지 않습니다.";
                }

                msg = cleanMessage;
              } else if (errType === "tensormergeerror" && err.message) {
                // 텐서 머지 에러: 서버 메시지를 정리하여 표시
                const cleanMessage = err.message
                  .replace(/\n/g, " ")
                  .replace(/Error\s*:\s*/g, "")
                  .replace(/ErrorLine:\s*\d+,?\s*/g, "")
                  .trim();
                msg = cleanMessage;
              } else if (errType === "outputdimensionerror" && err.message) {
                // 출력 차원 에러: 서버 메시지를 정리하여 표시
                const cleanMessage = err.message
                  .replace(/\n/g, " ")
                  .replace(/Error\s*:\s*/g, "")
                  .replace(/ErrorLine:\s*\d+,?\s*/g, "")
                  .trim();
                msg = cleanMessage;
              } else if (err.message) {
                // 일반적인 에러 메시지 정리
                const cleanMessage = err.message
                  .replace(/\n/g, " ")
                  .replace(/Error\s*:\s*/g, "")
                  .replace(/ErrorLine:\s*\d+,?\s*/g, "")
                  .trim();
                msg = cleanMessage;
              } else if (err.type) {
                msg = `알 수 없는 오류: ${err.type}`;
              } else {
                msg = "알 수 없는 오류가 발생했습니다.";
              }

              // 빈 문자열이나 null이면 오류 메시지 제거
              if (!msg || msg.trim() === "") {
                return null;
              }

              return {
                ...err,
                message: msg,
                line: err.line
              };
            }
            return { message: "알 수 없는 오류가 발생했습니다." };
          })
          .filter((e) => e !== null); // null 제거
        console.log("[DEBUG] 변환된 codeErrors:", codeErrors);

        // 오류 발생 시, 블록 구성 저장
        errorConfiguration = {
          hash: getCurrentConfigurationHash(),
          timeStamp: Date.now()
        };
      } else {
        if (errorBlockIds.size > 0) {
          clearErrorHighlights();
        }
        // 에러가 없으면 codeErrors도 초기화
        codeErrors = [];
      }
    } catch (error) {
      console.error("차원 에러 체크 실패:", error);
    } finally {
      // 차원 체크 완료 상태 설정
      isDimensionCheckComplete = true;
      updateErrorCheckStatus();
    }
  }

  // 블록 삭제 시 구성 변경 체크 (Block.svelte에서 사용)
  function deleteBlock() {
    const blockId = block.id;

    // 블록 삭제 전 상태 저장
    saveCanvasState("delete_block");

    blocks.update((bs) => bs.filter((b) => b.id !== blockId));
    connections.update((conns) => conns.filter((c) => c.from !== blockId && c.to !== blockId));
    selectedBlocks.update((s) => {
      const newSet = new Set(s);
      newSet.delete(blockId);
      return newSet;
    });
    optimizedBlockIds.delete(blockId);
    checkInputOutputCount();

    // 블록 구성 변경 체크
    checkAndClearErrorsOnConfigChange();
  }

  // 연결선 삭제 시 구성 변경 체크 (ConnectionLine.svelte에서 호출)
  function handleConnectionDelete(event) {
    // 연결선 삭제 전 상태 저장
    saveCanvasState("delete_connection");

    connections.update((list) => list.filter((c) => c.id !== event.detail.id));

    optimizedBlockIds.clear();

    // 블록 구성 변경 체크
    checkAndClearErrorsOnConfigChange();
    checkInputOutputCount();
  }

  // 블록 설정 변경 시 히스토리 저장
  function handleBlockOptionChange(event) {
    const { blockId } = event.detail;

    // 블록이 수정되면 모든 최적화 상태에 제거
    optimizedBlockIds.clear();

    // 설정 변경 전 상태 저장 (디바운스 적용)
    if (optionChangeTimeout) {
      clearTimeout(optionChangeTimeout);
    }
    optionChangeTimeout = setTimeout(() => {
      saveCanvasState("change_block_option");
      checkAndClearErrorsOnConfigChange();
    }, 100); // 0.1초 후 저장
    checkInputOutputCount();
  }

  // 포커스 이벤트 처리
  function handleInputFocus(event) {
    const { blockId, option } = event.detail;
    focusedInputs.add(`${blockId}-${option}`);
    isAnyInputFocused = true;
  }

  function handleInputBlur(event) {
    const { blockId, option } = event.detail;
    focusedInputs.delete(`${blockId}-${option}`);
    isAnyInputFocused = focusedInputs.size > 0;
  }

  async function handleSaveProject(event) {
    const { name, description } = event.detail;
    let blockList, connectionList, canvas;
    blocks.subscribe((v) => (blockList = v))();
    connections.subscribe((v) => (connectionList = v))();
    canvasView.subscribe((v) => (canvas = v))();

    // compile/fit 정보 추출 (기본값 사용)
    const compile = {
      optimizer: {
        type: trainingOptimizer,
        learning_rate: trainingLearningRate
      },
      loss: trainingLoss,
      metrics: ["accuracy"]
    };
    const fit = {
      epochs: trainingEpochs,
      batch_size: trainingBatchSize
    };

    // 새 포맷으로 변환
    console.log("프로젝트 저장 시 최적화된 블록 ID:", Array.from(optimizedBlockIds));
    const projectData = convertToServerFormat(
      blockList,
      connectionList,
      canvas,
      name,
      description,
      compile,
      fit,
      Array.from(optimizedBlockIds)
    );

    if (!currentProjectId) {
      // 신규 프로젝트 생성
      const created = await createProject(projectData);
      if (created) {
        currentProjectId = created;
        currentProjectName = name;
        currentProjectDescription = description;
        copiedBlocks = []; // 새 프로젝트 생성 시 복사 버퍼 초기화
        showToastMessage(`${name} 저장되었습니다!`, "success");
        showSaveModal = false;
        goto(`?project=${currentProjectId}`, { invalidateAll: true });
      } else {
        showToastMessage("저장에 실패했습니다.", "error");
      }
    } else {
      // 기존 프로젝트 수정
      const updated = await updateProject(currentProjectId, {
        ...projectData,
        name: name,
        description: description
      });
      if (updated !== null) {
        copiedBlocks = []; // 기존 프로젝트 저장 시 복사 버퍼 초기화
        currentProjectName = name;
        currentProjectDescription = description;
        showToastMessage("저장되었습니다!", "success");
        showSaveModal = false;
      } else {
        showToastMessage("저장에 실패했습니다.", "error");
      }
    }
  }

  // 현재 프로젝트 저장 (토스트 알림용)
  async function saveCurrentProject() {
    let blockList, connectionList, canvas;
    blocks.subscribe((v) => (blockList = v))();
    connections.subscribe((v) => (connectionList = v))();
    canvasView.subscribe((v) => (canvas = v))();

    const compile = {
      optimizer: {
        type: trainingOptimizer,
        learning_rate: trainingLearningRate
      },
      loss: trainingLoss,
      metrics: ["accuracy"]
    };
    const fit = {
      epochs: trainingEpochs,
      batch_size: trainingBatchSize
    };

    const projectData = convertToServerFormat(
      blockList,
      connectionList,
      canvas,
      currentProjectName,
      currentProjectDescription,
      compile,
      fit,
      Array.from(optimizedBlockIds)
    );

    try {
      await updateProject(currentProjectId, {
        ...projectData,
        name: currentProjectName,
        description: currentProjectDescription
      });
      // 성공 토스트 표시
      showToastMessage(`${currentProjectName}이 수정되었습니다.`, "success");
      copiedBlocks = [];
    } catch (error) {
      console.error("프로젝트 저장 실패:", error);
      showToastMessage("프로젝트 저장에 실패했습니다.", "error");
    }
  }

  // 프로젝트 삭제
  async function handleDeleteProject(id) {
    if (!confirm("정말 삭제하시겠습니까?")) return;

    await deleteProject(id);

    if (currentProjectId === id) currentProjectId = null;

    showToastMessage("삭제되었습니다!", "success");
  }

  // 프로젝트 목록 불러오기(처음 진입 시)

  // --- 1. Helper: Map blockId to block info for error display ---
  $: errorBlockInfoList = Array.from(errorBlockIds).map((blockId) => {
    const block = get(blocks).find((b) => b.id === blockId);
    if (!block)
      return { id: blockId, title: `Unknown Block (${blockId})`, type: "", message: undefined };

    // input/output 개수 에러가 있으면 type/메시지 추가
    if (errorConfiguration?.type === "input_output_count") {
      return {
        id: block.id,
        title: block.title || block.id,
        type: block.apiData?.type || "",
        message: errorMessages[0] // 상세 메시지
      };
    }

    // 블록별 에러 메시지 매핑
    const codeError = (codeErrors || []).find(
      (e) => e.block_id === block.id || e.blockId === block.id
    );
    return {
      id: block.id,
      title: block.title || block.id,
      type: block.apiData?.type || "",
      message: codeError?.message // 블록별 에러 메시지
    };
  });

  // 입력/출력 블록 개수 체크 함수
  function checkInputOutputCount() {
    isErrorCheckInProgress = true;
    isInputOutputCheckComplete = false;

    const allBlocks = get(blocks);
    const allConnections = get(connections);

    // 1. 연결된 컴포넌트들을 분리하여 찾기
    const components = findConnectedComponents(allBlocks, allConnections);

    // 2. 연결된 데이터셋 블록이 포함된 컴포넌트 개수 체크
    let datasetComponentCount = 0;
    let datasetComponentBlocks = [];

    for (const component of components) {
      const datasetBlocks = component.filter(
        (b) => b.apiData?.type === "dataset" || b.apiData?.type === "custom_dataset"
      );
      // 연결된 데이터셋 블록이 있는 컴포넌트만 카운트
      if (datasetBlocks.length > 0 && component.length > 1) {
        datasetComponentCount++;
        datasetComponentBlocks.push(...datasetBlocks);
      }
    }

    let hasError = false;
    let errorBlockSet = new Set();
    let errorMsg = "";

    // 2-1. 같은 데이터셋이 여러 개 연결된 경우 체크
    for (const component of components) {
      const datasetBlocks = component.filter(
        (b) => b.apiData?.type === "dataset" || b.apiData?.type === "custom_dataset"
      );

      // 같은 컴포넌트 내에 데이터셋 블록이 2개 이상 있으면 오류
      if (datasetBlocks.length > 1) {
        hasError = true;
        datasetBlocks.forEach((b) => errorBlockSet.add(b.id));
        errorMsg += `[데이터셋 블록]은 같은 레이어 블록과 연결할 수 없습니다. 현재 ${datasetBlocks.length}개의 데이터셋이 연결되어 있습니다.\n`;
      }
    }

    // 연결된 데이터셋이 포함된 컴포넌트가 1개가 아니면 오류
    if (datasetComponentCount !== 1) {
      hasError = true;
      datasetComponentBlocks.forEach((b) => errorBlockSet.add(b.id));
      if (datasetComponentCount === 0) {
        errorMsg += `[데이터셋이 포함된 블록 구성]은 반드시 1개여야 합니다. 현재: 0개.\n`;
      } else {
        errorMsg += `[데이터셋이 포함된 블록 구성]은 반드시 1개여야 합니다. 현재: ${datasetComponentCount}개.\n`;
      }
    }

    // 3. 각 컴포넌트별로 출력 블록 개수 체크 (데이터셋이 포함된 컴포넌트만)
    for (const component of components) {
      const componentBlocks = component;
      const componentBlockIds = new Set(componentBlocks.map((b) => b.id));

      // 이 컴포넌트의 연결만 필터링
      const componentConnections = allConnections.filter(
        (c) => componentBlockIds.has(c.from) && componentBlockIds.has(c.to)
      );

      // in-degree, out-degree 계산
      const inDegree = new Map();
      const outDegree = new Map();
      componentBlocks.forEach((b) => {
        inDegree.set(b.id, 0);
        outDegree.set(b.id, 0);
      });
      componentConnections.forEach((c) => {
        inDegree.set(c.to, (inDegree.get(c.to) || 0) + 1);
        outDegree.set(c.from, (outDegree.get(c.from) || 0) + 1);
      });

      // 데이터셋 블록과 출력 블록 판별
      const datasetBlocks = componentBlocks.filter(
        (b) => b.apiData?.type === "dataset" || b.apiData?.type === "custom_dataset"
      );
      const outputBlocks = componentBlocks.filter((b) => outDegree.get(b.id) === 0);

      // 데이터셋이 포함된 컴포넌트에서만 출력 블록 개수 체크
      if (datasetBlocks.length > 0) {
        // 출력 블록이 1개가 아니면 오류
        if (outputBlocks.length !== 1) {
          hasError = true;
          outputBlocks.forEach((b) => errorBlockSet.add(b.id));
          if (outputBlocks.length === 0) {
            errorMsg += `[출력 블록]은 반드시 1개여야 합니다. 현재: 0개.`;
          } else {
            errorMsg += `[출력 블록]은 반드시 1개여야 합니다. 현재: ${outputBlocks.length}개.`;
          }
        }
      }
    }

    if (hasError) {
      errorBlockIds = new Set([...errorBlockSet]);
      errorMessages = [errorMsg];
      errorConfiguration = {
        hash: getCurrentConfigurationHash(),
        timeStamp: Date.now(),
        type: "input_output_count"
      };
    } else {
      if (errorConfiguration?.type === "input_output_count") {
        errorBlockIds = new Set();
        errorMessages = [];
        errorConfiguration = null;
      }
    }

    // 입출력 체크 완료 상태 설정
    isInputOutputCheckComplete = true;
    updateErrorCheckStatus();
  }

  // 에러 체크 상태 업데이트 함수
  function updateErrorCheckStatus() {
    // 입출력 체크와 차원 체크가 모두 완료되었을 때만 에러 체크 진행 상태 해제
    if (isInputOutputCheckComplete && isDimensionCheckComplete) {
      isErrorCheckInProgress = false;
    }
  }

  // 연결된 컴포넌트들을 찾는 함수
  function findConnectedComponents(allBlocks, allConnections) {
    const visited = new Set();
    const components = [];

    for (const block of allBlocks) {
      if (!visited.has(block.id)) {
        const component = [];
        const stack = [block];

        while (stack.length > 0) {
          const currentBlock = stack.pop();
          if (!visited.has(currentBlock.id)) {
            visited.add(currentBlock.id);
            component.push(currentBlock);

            // 연결된 블록들 찾기
            allConnections.forEach((conn) => {
              if (conn.from === currentBlock.id) {
                const nextBlock = allBlocks.find((b) => b.id === conn.to);
                if (nextBlock && !visited.has(nextBlock.id)) {
                  stack.push(nextBlock);
                }
              }
              if (conn.to === currentBlock.id) {
                const prevBlock = allBlocks.find((b) => b.id === conn.from);
                if (prevBlock && !visited.has(prevBlock.id)) {
                  stack.push(prevBlock);
                }
              }
            });
          }
        }

        if (component.length > 0) {
          components.push(component);
        }
      }
    }

    return components;
  }

  // === 실시간 에러 체크: blocks/connections 변경 시 차원 에러 체크 ===
  let dimensionErrorCheckTimeout = null;
  let configChangeCheckTimeout = null;

  function debounceCheckConfigChange() {
    if (configChangeCheckTimeout) clearTimeout(configChangeCheckTimeout);
    configChangeCheckTimeout = setTimeout(() => {
      checkAndClearErrorsOnConfigChange();
    }, 100); // 빠른 반응
  }

  function debounceCheckDimensionErrors() {
    if (dimensionErrorCheckTimeout) clearTimeout(dimensionErrorCheckTimeout);
    dimensionErrorCheckTimeout = setTimeout(() => {
      // 포커싱 중이거나 입출력 개수 에러가 있으면 차원 에러 체크 스킵
      if (isAnyInputFocused || errorConfiguration?.type === "input_output_count") {
        // 포커싱 중이거나 입출력 에러가 있으면 차원 체크를 스킵하지만 완료 상태는 설정
        isDimensionCheckComplete = true;
        updateErrorCheckStatus();
        return;
      }
      checkDimensionErrorsOnConnection();
    }, 400); // 느린 반응
  }

  $: {
    // blocks, connections이 바뀔 때마다 입출력 개수 체크 → 구성 변경 체크 → 차원 에러 체크 순서로 실행
    if (browser && $blocks && $connections && !isAnyInputFocused) {
      // 에러 체크 상태 초기화
      isErrorCheckInProgress = true;
      isInputOutputCheckComplete = false;
      isDimensionCheckComplete = false;

      checkInputOutputCount(); // 1. 입출력 개수 체크
      debounceCheckConfigChange(); // 2. 구성 변경 체크(빠름)
      debounceCheckDimensionErrors(); // 3. 차원 에러 체크(느림, 조건부)
    }
  }

  // 에러 체크 상태 추적 변수들
  let isErrorCheckInProgress = false;
  let isInputOutputCheckComplete = false;
  let isDimensionCheckComplete = false;

  // 포커싱 상태 추적 변수
  let focusedInputs = new Set();
  let isAnyInputFocused = false;

  $: isTrainingDisabled = (() => {
    // 에러 체크가 진행 중이면 비활성화
    if (isErrorCheckInProgress) return true;

    // 로그인하지 않아도 학습하기 버튼은 조건만 맞으면 활성화
    // if (!authUser) return true; // 이 줄 완전히 제거
    if ($blocks.length === 0 || $connections.length === 0) return true;
    if (
      errorConfiguration?.type === "input_output_count" ||
      errorBlockIds.size > 0 ||
      errorMessages.length > 0
    )
      return true;
    const orderResult = getTopologicalOrder();

    if (orderResult.error) return true;
    if (orderResult.sortedBlocks && orderResult.sortedBlocks.length < 2) return true;
    return false;
  })();

  // 레이어 최적화 버튼은 로그인 필요
  $: isOptimizeDisabled = (() => {
    // 에러 체크가 진행 중이면 비활성화
    if (isErrorCheckInProgress) return true;

    if (!authUser) return true; // 로그인 안했으면 비활성화
    // 나머지 조건은 학습하기와 동일
    if ($blocks.length === 0 || $connections.length === 0) return true;
    if (
      errorConfiguration?.type === "input_output_count" ||
      errorBlockIds.size > 0 ||
      errorMessages.length > 0
    )
      return true;
    const orderResult = getTopologicalOrder();
    if (orderResult.error) return true;
    if (orderResult.sortedBlocks && orderResult.sortedBlocks.length < 2) return true;
    return false;
  })();

  let showTrainingDisabledIcon = false;
  let showTrainingDisabledText = false;
  let trainingDisabledTextTimeout;

  // 레이어 최적화버튼 딸깍시 호출
  async function handleOptimizeClick() {
    if (isTraining || isTrainingDisabled) return;
    showOptimizeModal = true;
    let blockList, connectionList, canvas;
    blocks.subscribe((v) => (blockList = v))();
    connections.subscribe((v) => (connectionList = v))();
    canvasView.subscribe((v) => (canvas = v))();

    const compile = {
      optimizer: {
        type: trainingOptimizer,
        learning_rate: trainingLearningRate
      },
      loss: trainingLoss,
      metrics: ["accuracy"]
    };
    const fit = {
      epochs: trainingEpochs,
      batch_size: trainingBatchSize
    };

    // 이러면 안 돼요...
    const orderResult = getTopologicalOrder();
    if (orderResult.error) {
      if (showModalOnError) {
        errorMessages = [orderResult.error];
      }
      return null;
    }
    const { oldIdToNewIdMap } = orderResult;
    const newIdToOldIdMap = new Map(Array.from(oldIdToNewIdMap, ([key, value]) => [value, key]));

    const projectData = generateTrainingJSON();
    if (projectData.metadata) delete projectData.metadata;

    // WebSocket 연결
    if (optimizeSocket && optimizeSocket.readyState === WebSocket.OPEN) {
      optimizeSocket.close(1000, "새로운 최적화 요청");
    }
    optimizeSocket = new WebSocket(
      `${PUBLIC_APP_BASE.replace("https://", "wss://").replace("http://", "ws://")}/api/v1/ws/optimize`
    );

    optimizeSocket.onopen = () => {
      // Init 패킷 전송
      const initPacket = {
        id: "Init",
        code_lang: "keras",
        project: projectData
      };
      optimizeSocket.send(JSON.stringify(initPacket));

      // 연결 상태 주기적 확인 시작 (더 빠른 감지를 위해 500ms로 단축)
      optimizeConnectionCheckInterval = setInterval(() => {
        if (optimizeSocket && optimizeSocket.readyState !== WebSocket.OPEN) {
          clearInterval(optimizeConnectionCheckInterval);
          optimizeConnectionCheckInterval = null;
          if (showOptimizeModal) {
            showOptimizeModal = false;
            showToastMessage("최적화 중 연결이 끊어졌습니다.", "error");
            showRuntimeErrorModal = true;
            runtimeErrorMessage = "최적화 중 연결이 끊어졌습니다.";
          }
        }

        // 추가: 네트워크 연결 상태 확인
        if (!navigator.onLine && showOptimizeModal) {
          clearInterval(optimizeConnectionCheckInterval);
          optimizeConnectionCheckInterval = null;
          showOptimizeModal = false;
          showToastMessage("네트워크 연결이 끊어졌습니다.", "error");
          showRuntimeErrorModal = true;
          runtimeErrorMessage = "네트워크 연결이 끊어졌습니다.";
        }
      }, 500); // 500ms마다 확인 (더 빠른 감지)
    };

    optimizeSocket.onmessage = (event) => {
      let data;
      try {
        data = JSON.parse(event.data);
      } catch (e) {
        showToastMessage("최적화 패킷 파싱 오류", "error");
        return;
      }
      if (data.id === "InitAck") {
        // 최적화 시작됨 (로딩 유지)
      } else if (data.id === "EndAck" && data.project) {
        // 최적화 완료: 기존 프로젝트 덮어쓰기
        let oldBlocks;
        blocks.subscribe((v) => (oldBlocks = v))();

        // 이러면 안 돼요... (2)
        for (let input of data.project.inputs) {
          input.id = newIdToOldIdMap.get(input.id);
          input.next_ids = input.next_ids.map((nId) => newIdToOldIdMap.get(nId));
        }
        for (let layer of data.project.layers) {
          layer.id = newIdToOldIdMap.get(layer.id);
          layer.next_ids = layer.next_ids.map((nId) => newIdToOldIdMap.get(nId));
        }

        const optimizedBlocks = restoreBlocksFromServer(data.project);
        const mergedBlocks = oldBlocks.map((oldBlock) => {
          const optBlock = optimizedBlocks.find((b) => b.id === oldBlock.id);
          if (optBlock) {
            // 블록 값이 실제로 변경되었는지 확인
            const hasValueChanged = hasBlockValueChanged(oldBlock, optBlock);

            // 값이 변경된 블록만 최적화된 블록 ID에 추가
            if (hasValueChanged) {
              optimizedBlockIds.add(oldBlock.id);
            }

            return {
              ...oldBlock,
              apiData: optBlock.apiData,
              parameterChild: optBlock.parameterChild,
              isOptimized: hasValueChanged
            };
          }
          return oldBlock;
        });
        const newConnections = restoreConnectionsFromServer(data.project);
        blocks.set(mergedBlocks);
        connections.set(newConnections);

        // duration이 있으면 초 단위로 변환하여 토스트 메시지 표시
        if (data.duration) {
          const durationInSeconds = Math.round(data.duration / 1000);
          showToastMessage(`레이어 최적화 완료! (${durationInSeconds}초 소요)`, "success");
        } else {
          showToastMessage("레이어 최적화가 완료되었습니다.", "success");
        }

        saveCanvasState("optimize");
        showOptimizeModal = false;
        if (optimizeConnectionCheckInterval) {
          clearInterval(optimizeConnectionCheckInterval);
          optimizeConnectionCheckInterval = null;
        }
        if (optimizeSocket) optimizeSocket.close();
        optimizeSocket = null;
      } else if (data.id === "RuntimeErrorAck") {
        showOptimizeModal = false;
        showToastMessage(
          "최적화 중 오류가 발생했습니다. 상세 내용은 아래 오류창을 확인하세요.",
          "error"
        );
        showRuntimeErrorModal = true;
        runtimeErrorMessage = data.message || "최적화 중 서버 오류 발생";
        if (optimizeConnectionCheckInterval) {
          clearInterval(optimizeConnectionCheckInterval);
          optimizeConnectionCheckInterval = null;
        }
        if (optimizeSocket) optimizeSocket.close();
        optimizeSocket = null;
      } else if (data.id === "BlockErrorAck") {
        showOptimizeModal = false;
        showToastMessage("최적화 중 레이어 구성 오류가 발생했습니다.", "error");
        showRuntimeErrorModal = true;
        runtimeErrorMessage = "레이어 구성이 잘못되었습니다";
        if (optimizeConnectionCheckInterval) {
          clearInterval(optimizeConnectionCheckInterval);
          optimizeConnectionCheckInterval = null;
        }
        if (optimizeSocket) optimizeSocket.close();
        optimizeSocket = null;
      }
    };

    optimizeSocket.onerror = (err) => {
      showOptimizeModal = false;
      showToastMessage("최적화 중 네트워크 오류가 발생했습니다.", "error");
      showRuntimeErrorModal = true;
      runtimeErrorMessage = "최적화 중 네트워크 오류가 발생했습니다.";
      if (optimizeConnectionCheckInterval) {
        clearInterval(optimizeConnectionCheckInterval);
        optimizeConnectionCheckInterval = null;
      }
      if (optimizeSocket) optimizeSocket.close();
      optimizeSocket = null;
    };

    optimizeSocket.onclose = (event) => {
      console.log("WebSocket closed with code:", event.code, "reason:", event.reason);

      // 웹소켓이 정상적으로 닫히지 않았고 최적화 모달이 열려있는 경우에만 에러 모달 표시
      if (event.code !== 1000 && showOptimizeModal) {
        showOptimizeModal = false;
        showToastMessage("최적화 중 연결이 끊어졌습니다.", "error");
        showRuntimeErrorModal = true;
        runtimeErrorMessage = "최적화 중 연결이 끊어졌습니다.";
      }

      // 추가: 비정상적인 종료 코드들에 대한 처리
      if (event.code === 1006 || event.code === 1011 || event.code === 1012) {
        // 1006: Abnormal Closure, 1011: Internal Error, 1012: Service Restart
        if (showOptimizeModal) {
          showOptimizeModal = false;
          showToastMessage("최적화 중 연결이 끊어졌습니다.", "error");
          showRuntimeErrorModal = true;
          runtimeErrorMessage = "최적화 중 연결이 끊어졌습니다.";
        }
      }

      if (optimizeConnectionCheckInterval) {
        clearInterval(optimizeConnectionCheckInterval);
        optimizeConnectionCheckInterval = null;
      }
      optimizeSocket = null;
    };
  }

  function handleCancelOptimize() {
    showOptimizeModal = false;
    if (optimizeConnectionCheckInterval) {
      clearInterval(optimizeConnectionCheckInterval);
      optimizeConnectionCheckInterval = null;
    }
    if (optimizeSocket) {
      optimizeSocket.close();
      optimizeSocket = null;
    }
  }

  let showOptimizeModal = false;
  // ... existing code ...

  let optimizeSocket = null;
  let optimizeConnectionCheckInterval = null;

  // 네트워크 상태 변화 감지 함수
  function handleNetworkChange() {
    if (!navigator.onLine && showOptimizeModal) {
      showOptimizeModal = false;
      showToastMessage("네트워크 연결이 끊어졌습니다.", "error");
      showRuntimeErrorModal = true;
      runtimeErrorMessage = "네트워크 연결이 끊어졌습니다.";

      if (optimizeConnectionCheckInterval) {
        clearInterval(optimizeConnectionCheckInterval);
        optimizeConnectionCheckInterval = null;
      }

      if (optimizeSocket) {
        optimizeSocket.close();
        optimizeSocket = null;
      }
    }
  }

  const handleLayoutBlocks = () => {
    const g = new Dagre.graphlib.Graph().setDefaultEdgeLabel(() => ({}));
    g.setGraph({ rankdir: "TB", edgesep: 300 });

    const canvasRect = document.getElementById("canvas-container").getBoundingClientRect();
    const scale = $canvasView.zoom;
    const offsetX = (-$canvasView.x + canvasRect.width / 2) / scale;
    const offsetY = (-$canvasView.y + canvasRect.height / 4) / scale;

    $blocks.forEach((block) => {
      const rect = document
        .getElementById("canvas-content")
        .querySelector(`div[data-block-id="${block.id}"]`)
        .getBoundingClientRect();

      g.setNode(block.id, {
        width: (rect.width ?? 240) / scale,
        height: (rect.height ?? 50) / scale
      });
    });
    $connections.forEach((connection) => {
      g.setEdge(connection.from, connection.to);
    });

    Dagre.layout(g);

    blocks.set(
      $blocks.map((block) => {
        const node = g.node(block.id);
        const rect = document
          .getElementById("canvas-content")
          .querySelector(`div[data-block-id="${block.id}"]`)
          .getBoundingClientRect();

        const x = node.x - (rect.width ?? 240) / scale / 2;
        const y = node.y - (rect.height ?? 50) / scale / 2;

        block.x = x + offsetX;
        block.y = y + offsetY;

        return block;
      })
    );
  };
</script>

<svelte:head>
  {#if mode.current === "dark"}
    {@html githubDark}
  {:else}
    {@html github}
  {/if}
</svelte:head>

<div class="canvas-wrapper">
  <!-- 모든 모달들과 캔버스를 {:else} 블록 안에 넣기 -->
  {#if showResultModal}
    <Tabs
      open={true}
      bind:liveData={liveTrainingData}
      projectName={currentProjectName}
      {projectId}
      userId={authUser?.email}
      on:close={handleModalClose}
      {errorMessages}
    />
  {/if}
  {#if showHelpModal}
    <HelpModal open={showHelpModal} on:close={() => (showHelpModal = false)} />
  {/if}

  {#if isEpochModalOpen}
    <EpochControlModal
      epochs={trainingEpochs}
      batchSize={trainingBatchSize}
      optimizer={trainingOptimizer}
      learningRate={trainingLearningRate}
      loss={trainingLoss}
      on:save={handleEpochSaveAndStartTraining}
      on:close={() => (isEpochModalOpen = false)}
    />
  {/if}
  <ConfirmationModal
    title="모두 삭제하시겠습니까?"
    message="캔버스 위의 모든 블록과 연결선이 영구적으로 삭제됩니다."
    open={showConfirmClearModal}
    on:confirm={handleConfirmClear}
    on:cancel={() => (showConfirmClearModal = false)}
  />

  <!-- 비활성화된 블록 모달 -->
  <ConfirmationModal
    title="사용 불가능한 블록"
    message="이 블록은 현재 서버에서 구현되지 않아 사용할 수 없습니다. 추후 업데이트를 기다려주세요."
    open={showDisabledBlockModal}
    on:confirm={() => (showDisabledBlockModal = false)}
    on:cancel={() => (showDisabledBlockModal = false)}
  />

  <!-- 저장 모달 -->
  {#if showSaveModal}
    <SaveProjectModal
      on:close={() => (showSaveModal = false)}
      on:save={handleSaveProject}
      on:error={(e) => {
        toastMessage = e.detail.message;
        toastType = "error";
        showToast = true;
      }}
    />
  {/if}

  <!-- 토스트 알림 -->
  <Toast
    show={showToast}
    message={toastMessage}
    type={toastType}
    on:close={() => (showToast = false)}
  />

  <!-- 런타임 오류 모달 -->
  <RuntimeErrorModal
    open={showRuntimeErrorModal}
    errorMessage={runtimeErrorMessage}
    on:close={() => {
      showRuntimeErrorModal = false;
      clearErrorHighlights();
    }}
  />

  <!-- 로그 목록 모달 -->
  {#if showLogListModal}
    <LogListModal
      open={true}
      userId={authUser?.email || ""}
      projectId={currentProjectId}
      on:close={handleLogListClose}
      on:selectLog={handleLogSelect}
    />
  {/if}

  <!-- splitter-container를 {:else} 블록 안으로 이동 -->
  <div class="flex size-full flex-row">
    <div class="left-panel" style="width: {isCodeView ? splitterPosition : 100}%;">
      <div
        role="button"
        id="canvas-container"
        tabindex="0"
        class="canvas-container dark:bg-neutral-800"
        on:dragover={handleDragOver}
        on:drop={handleDrop}
        on:wheel={handleWheel}
        on:mousedown={handleCanvasMouseDown}
        on:mousemove={handleCanvasMouseMoveForPaste}
        on:contextmenu|preventDefault
        style="
            background-size: {gridSize}px {gridSize}px;
            background-position: {gridPositionX}px {gridPositionY}px;
          "
      >
        {#if isSelecting}
          <div
            class="selection-box"
            style="left:{selectionRect.x}px; top:{selectionRect.y}px; width:{selectionRect.width}px; height:{selectionRect.height}px;"
          ></div>
        {/if}
        <div
          id="canvas-content"
          class="canvas-content"
          style="transform: translate({$canvasView.x}px, {$canvasView.y}px) scale({$canvasView.zoom});"
        >
          <svg class="connection-svg">
            {#each $connections as conn (conn.id)}
              <ConnectionLine {blocks} {conn} on:deleteConnection={handleConnectionDelete} />
            {/each}
            {#if connecting}
              <line
                x1={connecting.startPos.x}
                y1={connecting.startPos.y}
                x2={mousePos.x}
                y2={mousePos.y}
                class="connecting-line-preview"
              />
            {/if}
          </svg>

          {#each $blocks as block (block.id)}
            <Block
              {block}
              {blocks}
              {connections}
              {selectedBlocks}
              selected={$selectedBlocks.has(block.id)}
              hasError={errorBlockIds.has(block.id)}
              isOptimized={optimizedBlockIds.has(block.id)}
              on:startConnection={handleStartConnection}
              on:optionChange={handleBlockOptionChange}
              on:inputFocus={handleInputFocus}
              on:inputBlur={handleInputBlur}
              isLoggedIn={!!authUser}
            />
          {/each}
        </div>
      </div>

      <!--왼쪽툴바's -->
      <div class="toolbar-group toolbar-left bg-secondary border-border border-2 shadow-2xl">
        <button class="toolbar-button" on:click={() => (showHelpModal = true)} title="도움말">
          <HelpCircle size={30} />
        </button>
        <button class="toolbar-button" on:click={clearAll} title="전체삭제">
          <Trash2 size={30} />
        </button>

        {#if authUser}
          <button class="toolbar-button" on:click={handleSaveClick} title="저장하기">
            <Save size={30} />
          </button>
        {/if}

        <button
          class="toolbar-button"
          on:click={isCodeView ? closeCodeView : showCode}
          title={isCodeView ? "코드뷰 닫기" : "코드보기"}
        >
          {#if isCodeView}
            <X size={30} />
          {:else}
            <CodeXml size={30} />
          {/if}
        </button>

        {#if authUser}
          <button class="toolbar-button" on:click={() => (showLogListModal = true)} title="로그">
            <FileText size={30} />
          </button>
        {/if}

        <button class="toolbar-button" on:click={handleLayoutBlocks} title="블록 정렬">
          <ArrowDownNarrowWide size={30} />
        </button>
      </div>

      <!-- 오른쪽 툴바 (배율만 있음)-->
      <div class="toolbar-right-wrapper">
        <div class="toolbar-group bg-secondary border-border border-2 shadow-2xl">
          <button class="zoom-button" on:click={zoomOut}><Minus /></button>
          <input
            type="range"
            min="0.1"
            max="3"
            step="0.01"
            on:input={handleSliderChange}
            bind:value={$canvasView.zoom}
          />
          <button class="zoom-button" on:click={zoomIn}><Plus /></button>
          <span>
            <input
              class="zoom-input"
              type="text"
              value={Math.round($canvasView.zoom * 100)}
              on:input={handleZoomInput}
              on:keydown={handleZoomKeydown}
            /> %</span
          >
        </div>
      </div>

      <!-- 웹소켓 상태 박스 -->
      <div class="websocket-status-box">
        <div class="status-indicator" class:connected={isConnected}></div>
        <span class="status-text">{apiResponse}</span>
      </div>

      <!-- 하단 오른쪽 컨트롤들 -->
      <div class="bottom-right-controls">
        {#if errorBlockIds.size > 0}
          <div class="error-container-inline">
            <div
              role="presentation"
              class="error-icon-wrapper"
              on:click={() => (showErrorblocks = !showErrorblocks)}
              title="차원 에러가 발생했습니다. 클릭하여 자세한 내용을 확인하세요."
            >
              <AlertTriangle color="white" size={24} />
              <span class="error-badge">{errorBlockIds.size}</span>
            </div>
            {#if showErrorblocks}
              <div class="error-tooltip-inline">
                <div class="tooltip-content">
                  <h4 class="mb-2 text-center text-xl font-black text-red-500 dark:text-red-400">
                    에러 발생
                  </h4>

                  <!-- 입력/출력 개수 오류 -->
                  {#if errorConfiguration?.type === "input_output_count"}
                    <div class="error-section mb-3">
                      <h5 class="mb-1 font-normal text-red-500 dark:text-red-400">
                        데이터셋/출력 개수 오류
                      </h5>
                      <p class="mb-2 text-sm">
                        다음 블록에서 데이터셋/출력 개수 오류가 발생했습니다:
                      </p>
                      <ul class="mb-2">
                        {#each errorBlockInfoList as info}
                          <li class="mb-2">
                            <strong>{info.title}</strong>
                            <span class="text-black-500">({info.type})</span>
                            {#if info.message}
                              <div class="error-detail-message">{info.message}</div>
                            {/if}
                          </li>
                        {/each}
                      </ul>
                      <p class="text-sm text-gray-600 dark:text-gray-300">
                        데이터셋 블록과 출력 블록 개수를 확인하고 수정해주세요.
                      </p>
                    </div>
                  {/if}

                  <!-- 차원 불일치 오류 (DimensionError) -->
                  {#if codeErrors && codeErrors.some((e) => (e.type || "")
                          .toLowerCase()
                          .includes("dimension") && !(e.type || "")
                          .toLowerCase()
                          .includes("outputdimensionerror"))}
                    <div class="error-section mb-3">
                      <h5 class="mb-1 font-normal text-red-500 dark:text-red-400">
                        차원 불일치 오류
                      </h5>
                      <p class="mb-2 text-sm">다음 블록에서 차원 불일치 오류가 발생했습니다:</p>
                      <ul class="mb-2">
                        {#each codeErrors.filter((e) => (e.type || "")
                              .toLowerCase()
                              .includes("dimension") && !(e.type || "")
                              .toLowerCase()
                              .includes("outputdimensionerror")) as err}
                          <li class="mb-2">
                            <div class="error-block-header">
                              <strong>블록 #{err.block_id} Dimension Error</strong>
                            </div>
                            {#if err.data && (err.data.input_tensor || err.data.output_tensor)}
                              <div class="error-dimension-info">
                                <span class="text-xs text-gray-500">
                                  입력 차원: {err.data.input_tensor || "N/A"} | 출력 차원: {err.data
                                    .output_tensor || "N/A"}
                                </span>
                              </div>
                            {/if}
                            <div class="error-suggestion">
                              블록 #{err.block_id} 번째 블록에서 차원 에러가 발생했습니다.<br />
                              블록 구성을 확인해주세요.
                            </div>
                          </li>
                        {/each}
                      </ul>
                    </div>
                  {/if}

                  <!-- 값 오류 (ValueError) -->
                  {#if codeErrors && codeErrors.some((e) => (e.type || "")
                        .toLowerCase()
                        .includes("value"))}
                    <div class="error-section mb-3">
                      <h5 class="mb-1 font-normal text-red-500 dark:text-red-400">설정값 오류</h5>
                      <p class="mb-2 text-sm">다음 블록에서 설정값 오류가 발생했습니다:</p>
                      <ul class="mb-2">
                        {#each codeErrors.filter((e) => (e.type || "")
                            .toLowerCase()
                            .includes("value")) as err}
                          <li class="mb-2">
                            <div class="error-block-header">
                              <strong>블록 #{err.block_id} Value Error</strong>
                            </div>
                            <div class="error-suggestion">
                              블록 #{err.block_id} 번째에서 설정값 에러가 발생했습니다.<br />
                              설정값을 확인해주세요.
                            </div>
                          </li>
                        {/each}
                      </ul>
                    </div>
                  {/if}

                  <!-- 텐서 머지 오류 (TensorMergeError) -->
                  {#if codeErrors && codeErrors.some((e) => (e.type || "")
                        .toLowerCase()
                        .includes("tensormerge"))}
                    <div class="error-section mb-3">
                      <h5 class="mb-1 font-normal text-red-500 dark:text-red-400">
                        텐서 머지 오류
                      </h5>
                      <p class="mb-2 text-sm">다음 블록에서 텐서 머지 오류가 발생했습니다:</p>
                      <ul class="mb-2">
                        {#each codeErrors.filter((e) => (e.type || "")
                            .toLowerCase()
                            .includes("tensormerge")) as err}
                          <li class="mb-2">
                            <div class="error-block-header">
                              <strong>블록 #{err.block_id} Tensor Merge Error</strong>
                            </div>
                            <div class="error-suggestion">
                              블록 #{err.block_id} 번째 블록에서 텐서 머지 에러가 발생했습니다.<br
                              />
                              텐서 연결을 확인해주세요.
                            </div>
                          </li>
                        {/each}
                      </ul>
                    </div>
                  {/if}

                  <!-- 출력 차원 오류 -->
                  {#if codeErrors && codeErrors.some((e) => (e.type || "")
                        .toLowerCase()
                        .includes("outputdimensionerror"))}
                    <div class="error-section mb-3">
                      <h5 class="mb-1 font-normal text-red-500 dark:text-red-400">
                        출력 차원 오류
                      </h5>
                      <p class="mb-2 text-sm">다음 블록에서 출력 차원 오류가 발생했습니다:</p>
                      <ul class="mb-2">
                        {#each codeErrors.filter((e) => (e.type || "")
                            .toLowerCase()
                            .includes("outputdimensionerror")) as err}
                          <li class="mb-2">
                            <div class="error-block-header">
                              <strong>블록 #{err.block_id} Output Dimension Error</strong>
                            </div>
                            <div class="error-suggestion">
                              블록 #{err.block_id} 번째 블록에서 출력 차원 에러가 발생했습니다.<br
                              />
                              출력 차원을 확인해주세요.
                            </div>
                          </li>
                        {/each}
                      </ul>
                    </div>
                  {/if}

                  <!-- 기타 오류 -->
                  {#if codeErrors && codeErrors.some((e) => !(e.type || "")
                          .toLowerCase()
                          .includes("dimension") && !(e.type || "")
                          .toLowerCase()
                          .includes("value") && !(e.type || "")
                          .toLowerCase()
                          .includes("tensormerge") && !(e.type || "")
                          .toLowerCase()
                          .includes("outputdimensionerror"))}
                    <div class="error-section mb-3">
                      <h5 class="mb-1 font-normal text-red-500 dark:text-red-400">기타 오류</h5>
                      <p class="mb-2 text-sm">다음 블록에서 기타 오류가 발생했습니다:</p>
                      <ul class="mb-2">
                        {#each codeErrors.filter((e) => !(e.type || "")
                              .toLowerCase()
                              .includes("dimension") && !(e.type || "")
                              .toLowerCase()
                              .includes("value") && !(e.type || "")
                              .toLowerCase()
                              .includes("tensormerge") && !(e.type || "")
                              .toLowerCase()
                              .includes("outputdimensionerror")) as err}
                          <li class="mb-1 text-sm text-red-600">
                            {err.message}
                          </li>
                        {/each}
                      </ul>
                    </div>
                  {/if}

                  <!-- 에러가 없는 경우 (fallback) -->
                  {#if !errorConfiguration?.type && (!codeErrors || codeErrors.length === 0)}
                    <p>다음 블록에서 오류가 발생했습니다:</p>
                    <ul class="mb-2">
                      {#each errorBlockInfoList as info}
                        <li class="mb-2">
                          <strong>{info.title}</strong>
                          <span class="text-black-500">({info.type})</span>
                          {#if info.message}
                            <div class="error-detail-message">{info.message}</div>
                          {/if}
                        </li>
                      {/each}
                    </ul>
                    <p>블록의 설정값을 확인하고 수정해주세요.</p>
                  {/if}
                </div>
              </div>
            {/if}
          </div>
        {/if}

        {#if isTrainingDisabled && errorBlockIds.size === 0}
          <span
            role="presentation"
            class="training-alert-icon-left bg-orange-400 hover:-translate-y-1 hover:brightness-115"
            on:mouseenter={() => (showTrainingDisabledText = true)}
            on:mouseleave={() => (showTrainingDisabledText = false)}
          >
            <AlertCircle size={28} color="white" />
            {#if showTrainingDisabledText}
              <div
                class="training-disabled-tooltip bg-muted/50 rounded-2xl border border-orange-500 p-4 text-center text-base text-orange-500 shadow-xl brightness-85 backdrop-blur-md dark:border-orange-400 dark:text-orange-400"
              >
                블록 구성이 완료되지 않았습니다.<br />블록을 추가하여 연결해 주세요.
              </div>
            {/if}
          </span>
        {/if}

        <button
          class="optimize-button bg-green-500 {isOptimizeDisabled ? 'disabled-btn' : ''}"
          style="position: absolute; right: 0; bottom: 70px; width: 180px; height: 48px; border-radius: 1rem; font-size: 20px; font-weight: bold; color: white; border: none; cursor: pointer; box-shadow: 0 6px 16px rgba(0,0,0,0.12);"
          disabled={isTraining || isOptimizeDisabled}
          on:click={handleOptimizeClick}
        >
          모델 최적화
        </button>

        <button
          class="training-button bg-primary {isTrainingDisabled ? 'disabled-btn' : ''}"
          on:click={startTraining}
          disabled={isTraining || isTrainingDisabled}
        >
          학습하기
        </button>
      </div>
    </div>

    <!-- 코드 패널 -->
    {#if isCodeView}
      <div
        role="presentation"
        class="splitter bg-muted-foreground hover:bg-primary"
        on:mousedown={handleSplitterMouseDown}
      ></div>

      <div class="right-panel bg-sidebar" style="width: {100 - splitterPosition}%;">
        <div class="code-panel">
          <div class="code-header">
            <h3 class="truncate pr-4">파이썬 코드</h3>

            <div class="code-header-actions">
              <div class="action-buttons-container">
                {#if isLoadingCode}
                  <div class="loading-indicator">
                    <RefreshCw size={16} class="spinning" />
                    <span class="loading-text">생성 중...</span>
                  </div>
                {:else}
                  <button
                    class="action-button"
                    on:click={copyCodeSplitter}
                    title="코드 복사"
                    disabled={!generatedCode ||
                      generatedCode.startsWith("# 코드 생성 실패2") ||
                      generatedCode.startsWith("# 프로젝트에 오류가")}
                  >
                    <Copy size={16} />
                  </button>

                  <button
                    class="action-button"
                    on:click={downloadCodeSplitter}
                    title="코드 다운로드"
                    disabled={!generatedCode ||
                      generatedCode.startsWith("# 코드 생성 실패3") ||
                      generatedCode.startsWith("# 프로젝트에 오류가")}
                  >
                    <Download size={16} />
                  </button>

                  <button
                    class="refresh-button"
                    on:click={refreshCode}
                    title="새로고침"
                    disabled={isLoadingCode}
                  >
                    <RefreshCw size={16} />
                  </button>
                {/if}
              </div>
              <button
                class="close-button hover:text-destructive"
                on:click={closeCodeView}
                title="코드뷰 닫기"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          <!-- 라인별 에러 표시 적용 -->
          <div class="code-content relative">
            <div class="code-container absolute top-0 left-0 w-9/10">
              <Highlight language={python} code={generatedCode} let:highlighted>
                <CodeLineNumbers
                  {highlighted}
                  highlightedLines={codeErrors.map((e) => e.line)}
                  --highlighted-background="#EA5B6FAA"
                />
              </Highlight>
            </div>
          </div>
        </div>
      </div>
    {/if}
  </div>
</div>

<svelte:window on:keydown={handleKeyDown} />

<OptimizeModal open={showOptimizeModal} on:cancel={handleCancelOptimize} />

<style>
  .canvas-wrapper {
    position: relative;
    width: 100%;
    height: 100%;
  }
  /*캔버스 백그라운드 컬러  */
  .canvas-container {
    position: relative;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background-image: radial-gradient(
      color-mix(in srgb, var(--muted-foreground) 35%, transparent) 1px,
      transparent 1px
    );
  }
  .canvas-container:focus {
    outline: none;
  }
  .canvas-content {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    height: 100%;
    transform-origin: top left;
  }
  .selection-box {
    position: absolute;
    border: 1px solid var(--primary);
    background-color: rgba(41, 128, 185, 0.2);
    z-index: 999;
    pointer-events: none;
  }
  .connection-svg {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    overflow: visible;
  }
  .connecting-line-preview {
    stroke: var(--muted-foreground);
    stroke-width: 2;
    stroke-dasharray: 5, 5;
  }
  .toolbar-group {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 12px;
    border-radius: 8px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    backdrop-filter: blur(5px);
  }
  .toolbar-left {
    position: absolute;
    top: 10px;
    left: 15px;
    z-index: 1000;
  }
  /* --- 신규 기능 추가: 오른쪽 툴바들을 감싸는 컨테이너 스타일 --- */
  .toolbar-right-wrapper {
    position: absolute;
    top: 10px;
    right: 15px;
    z-index: 1000;
    display: flex;
    align-items: center;
    gap: 10px; /* 새 툴바와 기존 줌 툴바 사이의 간격 */
  }

  /* 툴바 디자인 설정*/
  .toolbar-button {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 50px;
    height: 45px;
    padding: 0;
    border: 1px solid var(--border);
    border-radius: 6px;
    cursor: pointer;
    transition: background-color 0.2s;
  }
  .toolbar-button:hover {
    background-color: var(--muted-foreground);
  }

  .zoom-button {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    border: 1px solid var(--border);
    font-size: 16px;
    font-weight: bold;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
  }
  .zoom-button:hover {
    background-color: var(--muted-foreground);
  }
  .zoom-input {
    width: 45px;
    text-align: center;
    border: 1px solid var(--border);
    border-radius: 4px;
    padding: 4px;
  }
  .websocket-status-box {
    position: absolute;
    bottom: 20px;
    left: 20px;
    z-index: 1000;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    border-radius: 8px;
    font-size: 14px;
  }
  .status-indicator {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background-color: #e74c3c;
    transition: background-color 0.3s;
  }
  .status-indicator.connected {
    background-color: #2ecc71;
  }
  .status-text {
    flex-grow: 1;
    white-space: pre-wrap;
    max-width: 300px;
    line-height: 1.4;
  }
  .bottom-right-controls {
    position: absolute;
    right: 15px;
    bottom: 10px;
    z-index: 1000;
    display: flex;
    align-items: flex-end;
    flex-direction: row;
    gap: 15px;
  }
  .error-container-inline {
    display: flex;
    align-items: flex-end;
    position: static;
    margin-bottom: 0;
  }
  .error-tooltip-inline {
    position: absolute;
    right: 120px;
    bottom: 60px;
    z-index: 1001;
    max-width: 350px;
    min-width: 300px;
    background: var(--error-tooltip-bg, rgba(255, 255, 255, 0.95));
    border: 2px solid #e74c3c;
    border-radius: 18px;
    box-shadow: 0 8px 32px rgba(231, 76, 60, 0.18);
    padding: 18px 18px 12px 18px;
    /* color: #e74c3c; */
    font-size: 16px;
    animation: tooltipFadeIn 0.2s ease-out;
  }
  /* 다크 모드 대응 */
  :global(.dark) .error-tooltip-inline {
    background: var(--error-tooltip-bg-dark, rgba(30, 30, 30, 0.98));
    color: #ffffff;
    border-color: #ff6f61;
  }
  .training-button {
    padding: 12px 24px;
    border: none;
    border-radius: 1rem;
    color: white;
    font-size: 20px;
    font-weight: bold;
    cursor: pointer;
  }
  .training-button:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 16px rgba(0, 0, 0, 0.2);
    background: linear-gradient(45deg, #4ea8e1, #3498db);
    transition: all 0.2s ease;
  }

  /* 스플리터 관련 CSS 스타일 */
  .left-panel {
    position: relative;
    height: 100%;
    min-width: 200px;
  }

  .right-panel {
    height: 100%;
    min-width: 200px;
  }

  .splitter {
    width: 4px;
    cursor: col-resize;
    position: relative;
    transition: background-color 0.2s;
  }

  .code-panel {
    height: 100%;
    display: flex;
    flex-direction: column;
    border-left: 1px solid #e0e0e0;
  }

  .code-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 15px 20px;
    border-bottom: 1px solid #e0e0e0;
  }

  .code-header h3 {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
  }

  .code-header-actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .action-buttons-container {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 120px;
    height: 50px;
    min-width: 120px;
  }

  .loading-indicator {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 15px;
  }

  .loading-indicator :global(.spinning) {
    animation: spin 1s linear infinite;
  }

  .loading-text {
    flex: 1;
    text-align: left;
  }

  @keyframes spin {
    from {
      transform: rotate(0deg);
    }
    to {
      transform: rotate(360deg);
    }
  }

  .action-button,
  .refresh-button {
    background: none;
    border: 1px solid #ddd;
    cursor: pointer;
    padding: 6px;
    border-radius: 4px;
    transition: all 0.2s;
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 32px;
    height: 32px;
  }

  .action-button:hover:not(:disabled),
  .refresh-button:hover:not(:disabled) {
    background-color: #e9ecef;
    color: #333;
    border-color: #adb5bd;
  }

  .action-button:disabled,
  .refresh-button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .close-button {
    background: none;
    border: none;
    cursor: pointer;
    padding: 4px;
    border-radius: 4px;
    transition: background-color 0.2s;
  }

  /* 파이썬 코드보기 기능 에러 라인 디자인 */
  .code-content {
    flex: 1;
    padding: 0;
    overflow-y: auto;
    height: 100%;
    max-height: none;
  }

  .code-container {
    font-size: 15px;
    line-height: 1.5;
    border: 1px solid #d3d3d3;
    margin: 20px;
    border-radius: 8px;
  }

  .training-button:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 16px rgba(0, 0, 0, 0.2);
    background: linear-gradient(45deg, #4ea8e1, #3498db);
  }

  .error-icon-wrapper {
    position: relative;
    width: 48px;
    height: 48px;
    background-color: #e74c3c;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    box-shadow: 0 4px 12px rgba(231, 76, 60, 0.4);
    transition: all 0.2s ease;
  }
  .error-icon-wrapper:hover {
    transform: translateY(-2px) scale(1.05);
    box-shadow: 0 6px 16px rgba(231, 76, 60, 0.5);
  }
  .error-badge {
    position: absolute;
    top: -2px;
    right: -2px;
    background-color: #c0392b;
    color: white;
    border-radius: 50%;
    width: 20px;
    height: 20px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 12px;
    font-weight: bold;
    border: 2px solid white;
  }

  .tooltip-content {
    padding: 16px;
    max-height: 500px;
    overflow-y: scroll;
    overflow-x: auto;
  }

  .tooltip-content::-webkit-scrollbar {
    width: 6px;
    height: 6px;
  }

  .tooltip-content::-webkit-scrollbar-track {
    border-radius: 3px;
  }

  .tooltip-content::-webkit-scrollbar-thumb {
    border-radius: 3px;
  }

  .tooltip-content h4 {
    margin: 0 0 10px 0;
    /* color: #e74c3c; */
    font-weight: 700;
  }

  .tooltip-content p {
    margin: 0 0 2px 0;
    font-size: 14px;
    line-height: 1.4;
  }

  .tooltip-content ul {
    margin: 6px 0;
    padding-left: 16px;
  }

  .tooltip-content li {
    font-size: 13px;
    margin-bottom: 6px;
    padding: 2px 0;
    border-bottom: 1px solid #f0f0f0;
  }

  .tooltip-content li:last-child {
    border-bottom: none;
  }

  @keyframes tooltipFadeIn {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .training-button.disabled-btn,
  .training-button:disabled {
    opacity: 0.5;
    filter: grayscale(1);
    cursor: not-allowed !important;
    position: relative;
  }

  .training-alert-icon-left {
    width: 48px;
    height: 48px;
    bottom: -55px;
    cursor: pointer;
    border-radius: 50%;
    padding: 2px;
    border: 2px solid orange;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s ease;
  }
  .training-alert-icon-left:active {
    box-shadow: 0 4px 16px rgba(255, 140, 0, 0.18);
  }
  .training-disabled-tooltip {
    position: absolute;
    left: 10%;
    top: -95px;
    width: 300px;
    transform: translate(-50%);
    z-index: 10;
  }

  .optimize-button {
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s;
    background: linear-gradient(45deg, #1abc9c, #27ae60);
  }
  .optimize-button:hover:not(:disabled) {
    filter: brightness(1.08);
    box-shadow: 0 8px 24px rgba(39, 174, 96, 0.18);
    background: linear-gradient(45deg, #27ae60, #1abc9c);
  }
  .optimize-button:disabled,
  .optimize-button.disabled-btn {
    opacity: 0.5;
    filter: grayscale(1);
    cursor: not-allowed !important;
    background: #bdbdbd !important;
    color: #fff !important;
    box-shadow: none;
  }
</style>
