import { Tooltip } from '../../chat/shared/Tooltip';
import React from 'react';
import { UsageRing } from '../shared/UsageRing';

// The tooltip content refreshes its usage data when it is shown. Detailed shows the content without the indicator.
export function UsageIcon({
  children,
  percent,
  detailed,
}: {
  children: React.ReactNode;
  percent?: number | null;
  detailed?: boolean;
}) {
  if (percent === null || percent === undefined) return null;
  if (detailed) return <>{children}</>;

  const displayLabel = `${Math.round(percent)}%`;

  return (
    <div className="min-w-0 flex-1 max-w-max">
      <Tooltip className="h-full" content={<div className="w-56 pt-1">{children}</div>}>
        <button
          aria-label={`Usage quota: ${displayLabel} used`}
          className="flex h-full w-full min-w-0 items-center rounded border-0 bg-background-secondary px-1.5
            text-ide-small text-foreground transition-colors outline-none cursor-default hover:bg-hover
            hover:text-foreground focus-visible:bg-hover focus-visible:text-foreground">
          <div className="flex min-w-0 items-center">
            <UsageRing percent={percent} kind="quota" />
            <span className="ml-1 min-w-0 truncate chat-max-600:hidden">{displayLabel}</span>
            <span className="invisible w-0" aria-hidden="true">&nbsp;</span>
          </div>
        </button>
      </Tooltip>
    </div>
  );
}
