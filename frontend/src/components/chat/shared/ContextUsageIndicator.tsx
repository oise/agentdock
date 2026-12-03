import { Tooltip } from './Tooltip';
import { UsageMetricRow } from '../../usage/shared/UsageMetricRow';
import { UsageRing } from '../../usage/shared/UsageRing';

interface ContextUsageIndicatorProps {
  used?: number;
  size?: number;
  /** Shows the details without the indicator. */
  detailed?: boolean;
}

function formatCompactTokens(value?: number): string {
  if (value === undefined) return '?';
  if (value < 1000) return value.toLocaleString();
  if (value < 100000) return `${parseFloat((value / 1000).toFixed(1))}k`;
  if (value < 1000000) return `${Math.round(value / 1000)}k`;
  return `${parseFloat((value / 1000000).toFixed(1))}m`;
}

export function ContextUsageIndicator({ used, size, detailed }: ContextUsageIndicatorProps) {
  if (used === undefined || size === undefined || size <= 0) return null;

  const percentUsed = Math.max(0, Math.min(100, Math.round((used / size) * 100)));
  const details = (
    <UsageMetricRow
      label="Context window"
      percent={percentUsed}
      meta={`${formatCompactTokens(used)} / ${formatCompactTokens(size)} tokens`}
      kind="context"
    />
  );
  if (detailed) return details;

  return (
    <div className="min-w-0 flex-1 max-w-max">
      <Tooltip
        className="h-full"
        content={<div className="w-56 pt-1">{details}</div>}
      >
        <button
          aria-label={`Context window: ${percentUsed}% used`}
          className="flex h-full w-full min-w-0 items-center px-1.5 appearance-none border-0 bg-background-secondary
          hover:text-foreground cursor-default transition-colors outline-none rounded hover:bg-hover
          text-ide-small group focus-visible:bg-hover focus-visible:text-foreground">
          <div className="flex min-w-0 items-center">
            <UsageRing percent={percentUsed} kind="context" />
            <span className="ml-1 min-w-0 truncate chat-max-600:hidden">{percentUsed}%</span>
            <span className="invisible w-0" aria-hidden="true">&nbsp;</span>
          </div>
        </button>
      </Tooltip>
    </div>
  );
}
