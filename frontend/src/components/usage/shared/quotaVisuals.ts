export type UsageSeverity = 'neutral' | 'ok' | 'warning' | 'critical';

export function clampPercent(value: number | null | undefined): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  return Math.max(0, Math.min(100, value));
}

export function getUsageSeverity(value: number | null | undefined): UsageSeverity {
  const percent = clampPercent(value);
  if (percent === null) return 'neutral';
  if (percent >= 90) return 'critical';
  if (percent >= 75) return 'warning';
  return 'ok';
}

/** The text color showing the usage: its kind's color until it nears the limit. */
export function usageColorClassName(percent: number | null | undefined, kind: 'quota' | 'context'): string {
  const severity = getUsageSeverity(percent);
  if (severity === 'critical') return 'text-error';
  if (severity === 'warning') return 'text-warning';
  return kind === 'context' ? 'text-context' : 'text-link';
}

export function formatUsagePercent(value: number | null | undefined, digits = 0): string {
  const percent = clampPercent(value);
  if (percent === null) return 'N/A';
  return digits > 0
    ? `${parseFloat(percent.toFixed(digits))}% used`
    : `${Math.round(percent)}% used`;
}
