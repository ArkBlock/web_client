/**
 * 유틸리티
 */
import type { ProgressData } from './types.js';

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}초`;
  return `${(ms / 60000).toFixed(1)}분`;
}

export function getProgressPercentage(currentProgress: ProgressData | null): number {
  if (!currentProgress) return 0;
  return (currentProgress.epochs / currentProgress.total_epochs) * 100;
}

export function getBatchProgress(currentProgress: ProgressData | null): number {
  if (!currentProgress) return 0;
  const currentEpoch = currentProgress.epochs - 1;
  const currentBatch = currentProgress.batches[currentEpoch] || 0;
  return (currentBatch / currentProgress.total_batches) * 100;
}
