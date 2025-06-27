// src/lib/types.ts - 공통 타입 정의

export interface Block {
  id: number;
  type: string;
  x: number;
  y: number;
  options: LayerOptions;
}

export interface Connection {
  from: number;
  to: number;
}

export interface BlockTemplate {
  title: string;
  options: LayerOptions;
}

export interface BlockOption {
  type: string;
  default: any;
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

export interface ErrorAckData extends WebSocketMessage {
  run_id: string;
  message: string;
}

export interface EndAckData extends WebSocketMessage {
  run_id: string;
  duration: number;
  loss: number[];
  acc: number[];
  val_loss: number[];
  val_acc: number[];
}

export interface ProjectJSON {
  version: number;
  inputs: Array<{ id: number }>;
  layers: Array<{
    id: number;
    type: string;
    options: LayerOptions;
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

export interface LayerOptions {
  filters?: number;
  units?: number;
  kernel_size?: number[] | string;
  pool_size?: number[] | string;
  strides?: number[] | string;
  activation?: string | null;
  [key: string]: string | number | boolean | null | number[] | undefined;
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
