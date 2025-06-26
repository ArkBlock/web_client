import { writable } from "svelte/store";

// [수정] 블록 데이터 구조에 parameterChild 속성 추가
// 예시: { id: 1, type: 'Dense', category: 'layer', ..., parameterChild: { type: 'Relu', ... } }
export const blocks = writable([]);
