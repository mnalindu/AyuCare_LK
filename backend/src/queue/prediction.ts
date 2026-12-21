export interface PredictionBasis {
  baselineMinutes: number;
  basis: 'fallback' | 'doctor_median';
  sampleCount: number;
}

export function consultationBaseline(durations: number[], fallbackMinutes: number): PredictionBasis {
  const valid = durations.filter((value) => Number.isFinite(value) && value >= 1 && value <= 180).sort((a, b) => a - b);
  if (valid.length < 3) return { baselineMinutes: fallbackMinutes, basis: 'fallback', sampleCount: valid.length };
  const mid = Math.floor(valid.length / 2);
  const median = valid.length % 2 ? valid[mid] : (valid[mid - 1] + valid[mid]) / 2;
  return { baselineMinutes: Math.max(1, Math.ceil(median)), basis: 'doctor_median', sampleCount: valid.length };
}

export function remainingMinutes(startedAt: Date | null, baselineMinutes: number, now: Date, calledWithoutStart = false): number {
  if (calledWithoutStart) return baselineMinutes;
  if (!startedAt) return 0;
  return Math.max(0, Math.ceil(baselineMinutes - (now.getTime() - startedAt.getTime()) / 60_000));
}

export function waitMinutes(waitingAhead: number, baselineMinutes: number, activeRemainingMinutes: number): number {
  return Math.max(0, waitingAhead * baselineMinutes + activeRemainingMinutes);
}
