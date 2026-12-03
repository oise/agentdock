import { useAdapterUsage } from '../../../hooks/useAdapterUsage';
import { AntigravityUsage, parseAntigravityQuotaRows } from '../AntigravityUsage';
import { UsageIcon } from './UsageIcon';

export function AntigravityChatUsage({ detailed }: { detailed?: boolean }) {
  const data = useAdapterUsage('antigravity');
  const rows = parseAntigravityQuotaRows(data);
  if (rows.length === 0) return null;

  return (
    <UsageIcon percent={Math.max(...rows.map((row) => row.percent))} detailed={detailed}>
      <AntigravityUsage stacked />
    </UsageIcon>
  );
}
