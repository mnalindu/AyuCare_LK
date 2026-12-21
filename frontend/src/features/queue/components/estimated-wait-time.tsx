import React from 'react';
import type { EstimatedWaitingTime } from '../types';
export function EstimatedWaitTime({ estimate, compact = false }: { estimate: EstimatedWaitingTime; compact?: boolean }) {
  return <span className={compact ? 'whitespace-nowrap text-xs text-text-muted' : 'block rounded-lg bg-teal-50 p-3 text-sm text-teal-700'} title="Illustrative estimate based on queue order and mock consultation duration">{compact ? '~' : 'Estimated wait: ~'}{estimate.estimatedMinutes} min{!compact && <span className="mt-1 block text-[11px]">Demo estimate · Position {estimate.position || '—'}</span>}</span>;
}
