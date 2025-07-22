import { browser } from "$app/environment";
import { PUBLIC_APP_API_BASE } from "$env/static/public";

export const APP_API_BASE = browser ? "/api" : PUBLIC_APP_API_BASE;

// --- 레이어 블록 ---
// [수정] 가장 긴 블록 이름("Max_pooling_2d")이 잘리지 않도록 너비 증가 (200 -> 250) [1]
export const LAYER_BLOCK_CORE_WIDTH = 300;
export const LAYER_BLOCK_PADDING = 1;
export const LAYER_BLOCK_BORDER = 1;
export const TOTAL_LAYER_BLOCK_WIDTH =
  LAYER_BLOCK_CORE_WIDTH + LAYER_BLOCK_PADDING * 2 + LAYER_BLOCK_BORDER * 2;

export const LAYER_BLOCK_CORE_MIN_HEIGHT = 40;
export const TOTAL_LAYER_BLOCK_HEIGHT =
  LAYER_BLOCK_CORE_MIN_HEIGHT + LAYER_BLOCK_PADDING * 2 + LAYER_BLOCK_BORDER * 2;

// --- 매개변수 블록 (중첩용) ---
export const PARAM_BLOCK_CORE_WIDTH = 80;
export const PARAM_BLOCK_PADDING = 8;
export const PARAM_BLOCK_BORDER = 2;
export const TOTAL_PARAM_BLOCK_WIDTH =
  PARAM_BLOCK_CORE_WIDTH + PARAM_BLOCK_PADDING * 2 + PARAM_BLOCK_BORDER * 2;

export const PARAM_BLOCK_CORE_HEIGHT = 24;
export const TOTAL_PARAM_BLOCK_HEIGHT =
  PARAM_BLOCK_CORE_HEIGHT + PARAM_BLOCK_PADDING * 2 + PARAM_BLOCK_BORDER * 2;

// --- 핸들 공통 ---
export const HANDLE_SIZE = 14;
export const HANDLE_BORDER = 2;
export const TOTAL_HANDLE_SIZE = HANDLE_SIZE + HANDLE_BORDER * 2;
export const HANDLE_OFFSET_FROM_EDGE = 9;
