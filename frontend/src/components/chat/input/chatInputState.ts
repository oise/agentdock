import type { MouseEventHandler } from 'react';
import {
  ApprovalMode,
  AvailableCommand,
  ChatAttachment,
  ConfigOption,
  DropdownOption,
} from '../../../types/chat';

export interface ChatInputProps {
  conversationId: string;
  contextTokensUsed?: number;
  contextWindowSize?: number;
  inputValue: string;
  composerLoadRevision?: number;
  onInputChange: (val: string) => void;
  onSend: () => void;
  /** Adds the message to the queue also when sending would add it to the running turn. */
  onQueue: () => void;
  scheduleEnabled?: boolean;
  onScheduleModeChange?: (enabled: boolean) => void;
  queueError?: string;
  onStop: () => void;
  isSending: boolean;
  /** Sending adds an unscheduled message to the turn the agent is running. */
  canSteer?: boolean;
  agentOptions: DropdownOption[];
  selectedAgentId: string;
  onAgentChange: (id: string) => void;
  selectedModelId: string;
  onModelChange: (id: string, targetAgentId?: string) => void;
  modeOptions: DropdownOption[];
  selectedModeId: string;
  onModeChange: (id: string) => void;
  reasoningEffortOptions: DropdownOption[];
  selectedReasoningEffortId: string;
  onReasoningEffortChange: (id: string) => void;
  additionalConfigOptions: ConfigOption[];
  onConfigOptionChange: (configId: string, value: string) => void;
  approvalMode: ApprovalMode;
  onApprovalModeChange: (mode: ApprovalMode) => void;
  hasSelectedAgent: boolean;
  availableCommands: AvailableCommand[];
  attachments: ChatAttachment[];
  onAttachmentsChange: (items: ChatAttachment[]) => void;
  onImageClick: (src: string) => void;
  onHeightChange?: (contentHeight: number) => void;
  customHeight?: number;
  onResizeStart?: MouseEventHandler<HTMLDivElement>;
  isResizing?: boolean;
  autoFocus?: boolean;
  isActive?: boolean;
}
