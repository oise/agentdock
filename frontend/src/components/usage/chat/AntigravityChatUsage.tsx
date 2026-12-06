import { useAdapterUsage } from '../../../hooks/useAdapterUsage';
import {
  AntigravityQuotaRow,
  AntigravityUsage,
  compareAntigravityQuotaTerm,
  parseAntigravityQuotaRows,
} from '../AntigravityUsage';
import { UsageIcon } from './UsageIcon';

function isGeminiQuota(text?: string): boolean {
  return text?.trim().toLowerCase().includes('gemini') === true;
}

function selectAntigravityDisplayPercent(rows: AntigravityQuotaRow[], modelId?: string): number | null {
  const wantGemini = isGeminiQuota(modelId);
  const matchingRows = rows.filter((row) => isGeminiQuota(row.label) === wantGemini);
  if (matchingRows.length === 0) return null;

  const sorted = [...matchingRows].sort(compareAntigravityQuotaTerm);
  const shorter = sorted[0].percent;
  if (sorted.length === 1) return shorter;

  const longer = Math.max(...sorted.slice(1).map((row) => row.percent));
  return longer > 89 && shorter <= 89 ? longer : shorter;
}

export function AntigravityChatUsage({ modelId }: { modelId?: string }) {
  const data = useAdapterUsage('antigravity');
  const rows = parseAntigravityQuotaRows(data);
  const percent = selectAntigravityDisplayPercent(rows, modelId);
  if (percent === null) return null;

  return (
    <UsageIcon percent={percent}>
      <AntigravityUsage stacked />
    </UsageIcon>
  );
}
