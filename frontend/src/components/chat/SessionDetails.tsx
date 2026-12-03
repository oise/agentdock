import { createContext, useContext } from 'react';
import { createPortal } from 'react-dom';
import { AdapterUsageLifecycleProvider } from '../../hooks/useAdapterUsage';
import { ChatUsageIndicator } from '../usage/chat/ChatUsageIndicator';
import { ContextUsageIndicator } from './shared/ContextUsageIndicator';

/** The details sidebar's content element; null on Home. */
export const DetailsSidebarContext = createContext<{ element: HTMLElement; hidden: boolean } | null>(null);

interface SessionUsageProps {
  agentId?: string;
  modelId?: string;
  isActive: boolean;
  isSending: boolean;
  contextTokensUsed?: number;
  contextWindowSize?: number;
}

/** Quota and context usage: indicators with tooltips, or the details themselves. */
export function SessionUsage({ detailed, agentId, modelId, isActive, isSending, contextTokensUsed, contextWindowSize }:
  SessionUsageProps & { detailed?: boolean }) {
  return (
    <>
      {agentId && (
        <AdapterUsageLifecycleProvider value={{ mode: 'chat', enabled: isActive, isSending }}>
          <ChatUsageIndicator agentId={agentId} modelId={modelId} detailed={detailed} />
        </AdapterUsageLifecycleProvider>
      )}
      <ContextUsageIndicator used={contextTokensUsed} size={contextWindowSize} detailed={detailed} />
    </>
  );
}

/**
 * The active chat's details in the details sidebar. While it is hidden, the input shows the indicators, which refresh
 * the usage instead.
 */
export function SessionDetails({ isActive, isSending, ...props }: SessionUsageProps) {
  const details = useContext(DetailsSidebarContext);
  if (!details || !isActive) return null;
  return createPortal(
    <SessionUsage {...props} detailed isActive={!details.hidden} isSending={isSending && !details.hidden} />,
    details.element
  );
}
