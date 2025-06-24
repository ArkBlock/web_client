//@ts-nocheck
/**
 * 1. 타입 정의 (ts_코드)
 */

/**
<script lang="ts">
    interface Block {
    id: number;
    type: string;
    x: number;
    y: number;
    options: Record<string, any>;
    }

  interface Connection {
    from: number;
    to: number;
  }

  interface ProgressData {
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

  interface EndData {
    duration: number;
    loss: number[];
    acc: number[];
    val_loss: number[];
    val_acc: number[];
  }
</script>
 */
