import { createContext, useContext } from 'react';
import { createPortal } from 'react-dom';
import type { ConversationNotesController } from '../../hooks/useConversationNotes';
import type { Message } from '../../types/chat';
import { ConversationActivity } from './ConversationActivity';
import { ConversationBookmarks } from './ConversationBookmarks';
import { ConversationNotes } from './ConversationNotes';

/** The details sidebar's content element; null on Home. */
export const DetailsSidebarContext = createContext<HTMLElement | null>(null);

interface SessionDetailsProps {
  conversationId: string;
  notes: ConversationNotesController;
  prompts: Message[];
  onOpenPrompt: (promptNumber: number) => void;
  onImageClick: (src: string) => void;
  previewImage: string | null;
  isActive: boolean;
}

/** The active chat's bookmarks and notes in the details sidebar. */
export function SessionDetails({ conversationId, notes, prompts, onOpenPrompt, onImageClick, previewImage, isActive }: SessionDetailsProps) {
  const detailsElement = useContext(DetailsSidebarContext);
  if (!detailsElement || !isActive) return null;
  return createPortal(
    <>
      <ConversationActivity prompts={prompts} onOpenPrompt={onOpenPrompt} />
      <ConversationBookmarks notes={notes} prompts={prompts} onOpenPrompt={onOpenPrompt} onOpenImage={onImageClick} previewImage={previewImage} />
      <ConversationNotes conversationId={conversationId} notes={notes} onImageClick={onImageClick} />
    </>,
    detailsElement
  );
}
