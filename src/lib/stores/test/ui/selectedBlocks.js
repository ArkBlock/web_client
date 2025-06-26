import { writable } from "svelte/store";

// Set 객체를 저장하는 writable 스토어 (블록 ID들의 집합)
// Set을 사용하여 중복을 방지하고 빠르게 블록 ID를 찾을 수 있습니다.
export const selectedBlocks = writable(new Set());
