import { useAdapterUsage } from '../../hooks/useAdapterUsage';
import { UsageMetricRow, usageRowsClassName } from './shared/UsageMetricRow';
import { formatResetAt, hasDisplayableQuotaReset } from './shared/formatResetAt';
import { clampPercent, formatUsagePercent } from './shared/quotaVisuals';

interface AntigravityBucket {
  name?: string;
  remaining_fraction: number;
  reset_time?: string;
}

interface AntigravityGroup {
  name: string;
  buckets: AntigravityBucket[];
}

interface AntigravityUsageData {
  quota?: {
    groups?: AntigravityGroup[];
  };
}

export interface AntigravityQuotaRow {
  label: string;
  bucketName?: string;
  percent: number;
  resetTime?: string;
}

const NUMBER_WORDS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

function formatGroupName(name: string): string {
  const trimmed = name.trim();
  const stripped = trimmed.replace(/\s*\bmodels\b/gi, '').replace(/\s{2,}/g, ' ').trim();
  return stripped || trimmed;
}

function formatBucketPeriod(name?: string): string | undefined {
  if (typeof name !== 'string') return undefined;
  const trimmed = name.trim();
  if (!trimmed) return undefined;

  const withoutSuffix = trimmed
    .replace(/\s+remaining$/i, '')
    .replace(/\s+limit$/i, '')
    .trim();
  const base = withoutSuffix || trimmed;

  if (/^weekly$/i.test(base)) return '7 day';
  if (/^daily$/i.test(base)) return '1 day';
  if (/^hourly$/i.test(base)) return '1 hour';

  return base
    .replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/gi, (word) => String(NUMBER_WORDS.indexOf(word.toLowerCase()) + 1))
    .replace(/\b(minutes?|mins?|hours?|hrs?|days?|weeks?|months?)\b/gi, (unit) => unit.toLowerCase());
}

function bucketDurationMinutes(bucketName?: string): number {
  const normalized = bucketName?.trim().toLowerCase() ?? '';
  if (/\bhourly\b/.test(normalized)) return 60;
  if (/\bdaily\b/.test(normalized)) return 60 * 24;
  if (/\bweekly\b/.test(normalized)) return 60 * 24 * 7;
  if (/\bmonthly\b/.test(normalized)) return 60 * 24 * 30;

  const match = normalized.match(/\b(\d+)[-\s]*(months?|w(?:eeks?)?|d(?:ays?)?|h(?:r|our)?s?|m(?:in(?:ute)?s?)?)\b/);
  if (!match) return Number.POSITIVE_INFINITY;
  const count = Number(match[1]);
  const unit = match[2];
  if (unit.startsWith('mo')) return count * 60 * 24 * 30;
  if (unit.startsWith('w')) return count * 60 * 24 * 7;
  if (unit.startsWith('d')) return count * 60 * 24;
  if (unit.startsWith('h')) return count * 60;
  return count;
}

function parseResetTimestamp(resetTime?: string): number {
  if (!resetTime) return Number.POSITIVE_INFINITY;
  const time = new Date(resetTime).getTime();
  return Number.isNaN(time) ? Number.POSITIVE_INFINITY : time;
}

export function compareAntigravityQuotaTerm(a: AntigravityQuotaRow, b: AntigravityQuotaRow): number {
  const durationA = bucketDurationMinutes(a.bucketName);
  const durationB = bucketDurationMinutes(b.bucketName);
  if (durationA !== durationB) return durationA - durationB;

  const timeA = parseResetTimestamp(a.resetTime);
  const timeB = parseResetTimestamp(b.resetTime);
  return timeA === timeB ? 0 : timeA - timeB;
}

export function parseAntigravityQuotaRows(json: string | null): AntigravityQuotaRow[] {
  if (!json) return [];

  try {
    const parsed = JSON.parse(json) as AntigravityUsageData;
    if (!Array.isArray(parsed?.quota?.groups)) return [];

    return parsed.quota.groups.flatMap((group) => {
      if (!group || typeof group.name !== 'string' || !Array.isArray(group.buckets)) return [];
      const label = formatGroupName(group.name);
      if (!label) return [];

      return group.buckets
        .flatMap((bucket) => {
          if (!bucket || typeof bucket.remaining_fraction !== 'number' || !Number.isFinite(bucket.remaining_fraction)) return [];
          if (bucket.remaining_fraction < 0 || bucket.remaining_fraction > 1) return [];
          if (bucket.reset_time && !hasDisplayableQuotaReset(bucket.reset_time)) return [];
          const percent = clampPercent((1 - bucket.remaining_fraction) * 100);
          if (percent === null) return [];
          return [{
            label,
            bucketName: formatBucketPeriod(bucket.name),
            percent,
            resetTime: bucket.reset_time,
          }];
        })
        .sort(compareAntigravityQuotaTerm);
    });
  } catch {
    return [];
  }
}

function QuotaLine({ row }: { row: AntigravityQuotaRow }) {
  const resetLabel = formatResetAt(row.resetTime);
  const label = row.bucketName
    ? (/\blimit$/i.test(row.bucketName) ? `${row.label} ${row.bucketName}` : `${row.label} ${row.bucketName} usage limit`)
    : `${row.label} usage limit`;
  return (
    <UsageMetricRow
      label={label}
      percent={row.percent}
      valueLabel={formatUsagePercent(row.percent)}
      meta={resetLabel ? `Resets: ${resetLabel}` : undefined}
    />
  );
}

const AGENT_ID = 'antigravity';

export function AntigravityUsage({ stacked = false }: { stacked?: boolean }) {
  const data = useAdapterUsage(AGENT_ID);
  const rows = parseAntigravityQuotaRows(data);
  if (rows.length === 0) return null;

  return (
    <div className={usageRowsClassName(stacked)}>
      {rows.map((row, index) => <QuotaLine key={`${row.label}-${row.bucketName || index}`} row={row} />)}
    </div>
  );
}
