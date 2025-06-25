/**
 * 1. 타입 정의
 */
export interface Block {
  id: number;
  type: string;
  x: number;
  y: number;
  // eslint-disable-next-line
  options: Record<string, any>;
}

export interface Connection {
  from: number;
  to: number;
}

export interface ProgressData {
  epochs: number;
  total_epochs: number;
  batches: (number | null)[];
  total_batches: number;
  epoch_total_durations: (number | null)[];
  batch_per_durations: (number | null)[];
  loss: (number | null)[];
  acc: (number | null)[];
  val_loss: (number | null)[];
  val_acc: (number | null)[];
}

export interface EndData {
  duration: number;
  loss: number[];
  acc: number[];
  val_loss: number[];
  val_acc: number[];
}

export type TrainingStatus = "waiting" | "initializing" | "training" | "completed" | "error";

export interface BlockTemplate {
  title: string;
  options: Record<
    string,
    {
      type: string;
      // eslint-disable-next-line
      default: any;
      label: string;
      options?: string[];
      step?: number;
      min?: number;
      max?: number;
    }
  >;
}

export interface AppState {
  blocks: Block[];
  connections: Connection[];
  selectedBlock: Block | null;
  blockCounter: number;
  isConnected: boolean;
  socket: WebSocket | null;
  apiResponse: string;
  trainingStatus: TrainingStatus;
  currentProgress: ProgressData | null;
  finalResults: EndData | null;
  runId: string | null;
}
