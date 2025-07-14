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

  // 모든 블록을 통합하여 저장 (category 구분 없이)
  const allBlocks = blocks.map((b) => ({
    id: b.id,
    type: b.type,
    title: b.title,
    category: b.category, // category 필드 추가
    color: b.color,
    apiData: b.apiData, // 전체 apiData 구조 저장
    next_ids: nextIdMap[b.id] || []
  }));

  // 각 블록의 위치 정보 (id와 [x, y] 좌표)
  const block_pos = blocks.map((b) => ({
    id: b.id,
    pos: [b.x, b.y]
  }));

  // 최종 서버 저장용 객체 반환
  return {
    version: 1,
    blocks: allBlocks, // 통합된 블록 배열
    metadata: {
      name,
      description,
      camera_pos: [canvas.x, canvas.y],
      camera_zoom: canvas.zoom,
      block_pos
    }
  };
}

// 블록 id 생성 유틸리티 (항상 int)
let nextBlockId = 1;
export function getNextBlockId(existingBlocks = []) {
  // 기존 블록들 중 최대 ID를 찾아서 nextBlockId를 업데이트
  if (existingBlocks.length > 0) {
    const maxExistingId = Math.max(
      ...existingBlocks.map((b) => {
        const id = typeof b.id === "number" ? b.id : parseInt(b.id, 10) || 0;
        return id;
      })
    );
    // nextBlockId가 maxExistingId보다 작거나 같으면 업데이트
    if (nextBlockId <= maxExistingId) {
      nextBlockId = maxExistingId + 1;
    }
  }

  // 현재 nextBlockId를 반환하고 증가
  const currentId = nextBlockId;
  nextBlockId++;
  return currentId;
}

// 서버에서 받은 데이터를 Svelte store용 blocks 배열로 복원하는 함수
export function restoreBlocksFromServer(data) {
  // 새로운 통합 형식 지원 (blocks 배열)
  if (data.blocks && Array.isArray(data.blocks)) {
    return data.blocks.map((b) => ({
      id: typeof b.id === "number" ? b.id : parseInt(b.id, 10),
      type: b.type ?? "unknown",
      title: b.title ?? b.type ?? "unknown",
      category: b.category ?? "layer", // category 필드 복원
      x:
        data.metadata?.block_pos?.find(
          (p) =>
            (typeof p.id === "number" ? p.id : parseInt(p.id, 10)) ===
            (typeof b.id === "number" ? b.id : parseInt(b.id, 10))
        )?.pos[0] ?? 0,
      y:
        data.metadata?.block_pos?.find(
          (p) =>
            (typeof p.id === "number" ? p.id : parseInt(p.id, 10)) ===
            (typeof b.id === "number" ? b.id : parseInt(b.id, 10))
        )?.pos[1] ?? 0,
      apiData: b.apiData ?? { type: b.type ?? "unknown", options: [] }, // apiData 구조 복원
      parameterChild: b.parameterChild ?? null,
      isSelected: false,
      isDragging: false,
      color: b.color ?? "#f3f6fa",
      isSettingsOpen: false,
      isRunning: false,
      hotkey: null
    }));
  }

  // 기존 형식 지원 (inputs/layers 분리) - 하위 호환성
  const inputBlocks = (data.inputs || []).map((b) => ({
    id: typeof b.id === "number" ? b.id : parseInt(b.id, 10),
    type: b.type ?? "unknown",
    title: b.title ?? b.type ?? "unknown",
    x:
      data.metadata?.block_pos?.find(
        (p) =>
          (typeof p.id === "number" ? p.id : parseInt(p.id, 10)) ===
          (typeof b.id === "number" ? b.id : parseInt(b.id, 10))
      )?.pos[0] ?? 0,
    y:
      data.metadata?.block_pos?.find(
        (p) =>
          (typeof p.id === "number" ? p.id : parseInt(p.id, 10)) ===
          (typeof b.id === "number" ? b.id : parseInt(b.id, 10))
      )?.pos[1] ?? 0,
    category: "input",
    apiData: {
      type: b.type ?? "unknown",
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
    color: b.color ?? "#f3f6fa",
    isSettingsOpen: false,
    isRunning: false,
    hotkey: null
  }));

  const layerBlocks = (data.layers || []).map((b) => ({
    id: typeof b.id === "number" ? b.id : parseInt(b.id, 10),
    type: b.type ?? "unknown",
    title: b.title ?? b.type ?? "unknown",
    x:
      data.metadata?.block_pos?.find(
        (p) =>
          (typeof p.id === "number" ? p.id : parseInt(p.id, 10)) ===
          (typeof b.id === "number" ? b.id : parseInt(b.id, 10))
      )?.pos[0] ?? 0,
    y:
      data.metadata?.block_pos?.find(
        (p) =>
          (typeof p.id === "number" ? p.id : parseInt(p.id, 10)) ===
          (typeof b.id === "number" ? b.id : parseInt(b.id, 10))
      )?.pos[1] ?? 0,
    category: "layer",
    apiData: {
      type: b.type ?? "unknown",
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
    color: b.color ?? "#f3f6fa",
    isSettingsOpen: false,
    isRunning: false,
    hotkey: null
  }));

  return [...inputBlocks, ...layerBlocks];
}

// 서버에서 받은 데이터를 Svelte store용 connections 배열로 복원하는 함수
export function restoreConnectionsFromServer(data) {
  const cons = [];

  // 새로운 통합 형식 지원 (blocks 배열)
  if (data.blocks && Array.isArray(data.blocks)) {
    data.blocks.forEach((b) => {
      (b.next_ids || []).forEach((to) => {
        cons.push({
          id: `conn-${Number(b.id)}-${Number(to)}`,
          from: Number(b.id),
          to: Number(to)
        });
      });
    });
    return cons;
  }

  // 기존 형식 지원 (inputs/layers 분리) - 하위 호환성
  // inputs의 next_ids 기반 연결 복원
  (data.inputs || []).forEach((b) => {
    (b.next_ids || []).forEach((to) => {
      cons.push({ id: `conn-${Number(b.id)}-${Number(to)}`, from: Number(b.id), to: Number(to) });
    });
  });

  // layers의 next_ids 기반 연결 복원
  (data.layers || []).forEach((b) => {
    (b.next_ids || []).forEach((to) => {
      cons.push({ id: `conn-${Number(b.id)}-${Number(to)}`, from: Number(b.id), to: Number(to) });
    });
  });

  return cons;
}
