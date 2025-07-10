// 서버 저장용 JSON 포맷으로 변환하는 함수
/* eslint-disable */
//@ts-nocheck

export function convertToServerFormat(blocks, connections, canvas, name, description) {
  const blockMap = {};
  blocks.forEach((b) => {
    blockMap[b.id] = b;
  });

  // 각 블록에서 연결된 다음 블록 ID 배열 생성
  const nextIdMap = {};
  connections.forEach((conn) => {
    if (!nextIdMap[conn.from]) nextIdMap[conn.from] = [];
    nextIdMap[conn.from].push(conn.to);
  });

  // 입력 블록 필터링 및 변환 (category가 'input' 또는 type이 'dataset', 'custom_dataset'인 경우)
  const inputBlocks = blocks.filter(
    (b) => b.category === "input" || b.type === "dataset" || b.type === "custom_dataset"
  );
  const inputs = inputBlocks.map((b) => ({
    id: b.id,
    type: b.type,
    next_ids: nextIdMap[b.id] || []
  }));

  // 레이어 블록 필터링 및 변환 (category가 'layer'인 경우)
  const layerBlocks = blocks.filter((b) => b.category === "layer");
  const layers = layerBlocks.map((b) => ({
    id: b.id,
    type: b.type,
    options: (b.apiData?.options || []).reduce((acc, opt) => {
      acc[opt.key] = opt.value;
      return acc;
    }, {}),
    next_ids: nextIdMap[b.id] || []
  }));

  // compile 블록 및 fit 블록 추출 (있을 경우)
  const compileBlock = blocks.find((b) => b.type === "compile");
  const fitBlock = blocks.find((b) => b.type === "fit");
  const compile = compileBlock
    ? (compileBlock.apiData?.options || []).reduce((acc, opt) => {
        acc[opt.key] = opt.value;
        return acc;
      }, {})
    : {};
  const fit = fitBlock
    ? (fitBlock.apiData?.options || []).reduce((acc, opt) => {
        acc[opt.key] = opt.value;
        return acc;
      }, {})
    : {};

  // 각 블록의 위치 정보 (id와 [x, y] 좌표)
  const block_pos = blocks.map((b) => ({
    id: b.id,
    pos: [b.x, b.y]
  }));

  // 최종 서버 저장용 객체 반환
  return {
    version: 1,
    inputs,
    layers,
    compile,
    fit,
    metadata: {
      name,
      description,
      camera_pos: [canvas.x, canvas.y],
      camera_zoom: canvas.zoom,
      block_pos
    }
  };
}

// 서버에서 받은 데이터를 Svelte store용 blocks 배열로 복원하는 함수
export function restoreBlocksFromServer(data) {
  // 입력 블럭 복원
  const inputBlocks = (data.inputs || []).map((b) => ({
    id: b.id,
    type: b.type,
    title: b.title ?? b.type, // title이 없으면 type으로 대체
    x: data.metadata?.block_pos?.find((p) => p.id === b.id)?.pos[0] ?? 0,
    y: data.metadata?.block_pos?.find((p) => p.id === b.id)?.pos[1] ?? 0,
    category: "input",
    apiData: {
      type: b.type,
      options: b.options
        ? Object.entries(b.options).map(([key, value]) => ({
            key,
            value,
            type: typeof value,
            label: key
          }))
        : []
    },
    parameterChild: null,
    isSelected: false,
    isDragging: false,
    color: "#f3f6fa",
    isSettingsOpen: false,
    isRunning: false,
    hotkey: null
  }));

  // 레이어 블럭 복원
  const layerBlocks = (data.layers || []).map((b) => ({
    id: b.id,
    type: b.type,
    title: b.title ?? b.type,
    x: data.metadata?.block_pos?.find((p) => p.id === b.id)?.pos[0] ?? 0,
    y: data.metadata?.block_pos?.find((p) => p.id === b.id)?.pos[1] ?? 0,
    category: "layer",
    apiData: {
      type: b.type,
      options: b.options
        ? Object.entries(b.options).map(([key, value]) => ({
            key,
            value,
            type: typeof value,
            label: key
          }))
        : []
    },
    parameterChild: null,
    isSelected: false,
    isDragging: false,
    color: "#f3f6fa",
    isSettingsOpen: false,
    isRunning: false,
    hotkey: null
  }));

  return [...inputBlocks, ...layerBlocks];
}

// 서버에서 받은 데이터를 Svelte store용 connections 배열로 복원하는 함수
export function restoreConnectionsFromServer(data) {
  const cons = [];

  // inputs의 next_ids 기반 연결 복원
  (data.inputs || []).forEach((b) => {
    (b.next_ids || []).forEach((to) => {
      cons.push({ id: `conn-${b.id}-${to}`, from: b.id, to });
    });
  });

  // layers의 next_ids 기반 연결 복원
  (data.layers || []).forEach((b) => {
    (b.next_ids || []).forEach((to) => {
      cons.push({ id: `conn-${b.id}-${to}`, from: b.id, to });
    });
  });

  return cons;
}
