import { ClaudeChatUsage } from './ClaudeChatUsage';
import { CopilotChatUsage } from './CopilotChatUsage';
import { CodexChatUsage } from './CodexChatUsage';
import { AntigravityChatUsage } from './AntigravityChatUsage';
import { CursorChatUsage } from './CursorChatUsage';

interface ChatUsageIndicatorProps {
  agentId: string;
  modelId?: string;
  detailed?: boolean;
}

function isOpenCodeOpenAiModel(agentId: string, modelId?: string): boolean {
  return agentId === 'opencode' && modelId?.trim().toLowerCase().startsWith('openai/') === true;
}

export function ChatUsageIndicator({ agentId, modelId, detailed }: ChatUsageIndicatorProps) {
  if (isOpenCodeOpenAiModel(agentId, modelId)) {
    return <CodexChatUsage detailed={detailed} />;
  }

  switch (agentId) {
    case 'claude-code':
      return <ClaudeChatUsage detailed={detailed} />;
    case 'codex':
      return <CodexChatUsage detailed={detailed} />;
    case 'antigravity':
      return <AntigravityChatUsage detailed={detailed} />;
    case 'github-copilot-cli':
      return <CopilotChatUsage detailed={detailed} />;
    case 'cursor-cli':
      return <CursorChatUsage modelId={modelId} detailed={detailed} />;
    default:
      return null;
  }
}
