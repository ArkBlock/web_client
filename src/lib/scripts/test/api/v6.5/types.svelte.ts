// src/lib/types.ts - 공통 타입 정의

export interface Block {
  id: number;
  type: string;
  x: number;
  y: number;
  options: Record<string, string | number | number[] | boolean | null>;
}

export interface Connection {
  from: number;
  to: number;
}

export interface BlockTemplate {
  title: string;
  options: Record<string, BlockOption>;
}

export interface BlockOption {
  type: string;
  default: string | number | boolean | string[] | null;
  label: string;
  options?: string[];
  step?: number;
  min?: number;
  max?: number;
}

export interface TrainingConfig {
  epochs: number;
  batchSize: number;
}

export interface WebSocketMessage {
  id: string;
  [key: string]: string | number | boolean | null | undefined | string[] | number[];
}

export interface ProgressData extends WebSocketMessage {
  epoch: number;
  total_epochs: number;
  batches: number[];
  total_batches: number;
  loss: number[];
  acc: number[];
  val_loss: number[];
  val_acc: number[];
}

export interface InitAckData extends WebSocketMessage {
  run_id: string;
}

export interface RuntimeErrorAck extends WebSocketMessage {
  run_id: string;
  message: string;
}

export interface BlockErrorAck extends WebSocketMessage {
  type: string;
  block_id: number;
  message: string;
  // eslint-disable-next-line
  [data: string]: any;
}

export interface EndAckData extends WebSocketMessage {
  run_id: string;
  duration: number;
  loss: number[];
  acc: number[];
  val_loss: number[];
  val_acc: number[];
}

// JSON 생성 시 사용되는 레이어 옵션 타입 (실제 값만)
export interface LayerOptions {
  // Conv2D 레이어 옵션
  filters?: number;
  kernel_size?: number[] | string;

  // Dense 레이어 옵션
  units?: number;

  // Pooling 레이어 옵션
  pool_size?: number[] | string;
  strides?: number[] | string;

  // 공통 옵션
  activation?: string | null;
}

// 더 유연한 옵션 타입 (필요시 사용)
export type FlexibleOptions = Record<string, unknown>;

export interface ProjectJSON {
  version: number;
  inputs: Array<{ id: number }>;
  layers: Array<{
    id: number;
    type: string;
    options: LayerOptions & Record<string, unknown>;
  }>;
  compile: {
    optimizer: string;
    loss: string;
    metrics: string[];
  };
  fit: {
    epochs: number;
    batch_size: number;
  };
}

// Svelte 5 상태 관리를 위한 타입들
export interface BlockState {
  blocks: Block[];
  connections: Connection[];
  selectedBlock: Block | null;
  blockCounter: number;
}

export interface ModalState {
  showModal: boolean;
  isTraining: boolean;
  runId: string | null;
  baseModalContent: string;
  currentEpochInfo: string;
}
