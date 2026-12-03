import type { ReactNode } from 'react';

import { formatUsagePercent, usageColorClassName } from './quotaVisuals';

/**
 * Quota rows one under another, or side by side in two columns while each gets 170px: a column takes at least half the
 * width less the 2rem gap, so there are never more than two.
 */
export const usageRowsClassName = (stacked: boolean) => stacked
  ? 'flex flex-col gap-y-3'
  : `grid w-full max-w-[640px] gap-x-8 gap-y-3
    grid-cols-[repeat(auto-fill,minmax(min(100%,max(170px,calc((100%_-_2rem)/2))),1fr))]`;

interface UsageMetricRowProps {
  label: string;
  percent: number | null;
  valueLabel?: string;
  meta?: ReactNode;
  kind?: 'quota' | 'context';
}

export function UsageMetricRow({
  label,
  percent,
  valueLabel,
  meta,
  kind = 'quota',
}: UsageMetricRowProps) {
  const resolvedValue = valueLabel ?? formatUsagePercent(percent);

  return (
    <div className="flex min-w-0 flex-col gap-1.5 text-xs text-foreground">
      <div className="flex items-baseline justify-between gap-2">
        <span className="truncate">{label}</span>
        <span className="shrink-0">{resolvedValue}</span>
      </div>
      {percent !== null && (
        // 4px: whole device pixels at the usual display scales (125%, 175%), so every bar renders equally high.
        <div className="relative h-[4px] overflow-hidden rounded-full">
          <div className="absolute inset-0 bg-foreground opacity-15" />
          <div style={{ width: `${percent}%` }} className={`relative h-full rounded-full bg-current ${usageColorClassName(percent, kind)}`} />
        </div>
      )}
      {meta ? <div className="truncate text-foreground-secondary">{meta}</div> : null}
    </div>
  );
}
