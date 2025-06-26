import { writable } from "svelte/store";

// { id: 'conn-123', from: 'block-id-1', to: 'block-id-2' } 형태의 객체 배열
export const connections = writable([]);
