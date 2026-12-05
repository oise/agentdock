import { useEffect, useRef, useState } from 'react';
import { StickyNote } from 'lucide-react';
import type { ChatAttachment, ConversationNotesPayload } from '../../types/chat';
import { ACPBridge } from '../../utils/bridge';
import { Tooltip } from '../chat/shared/Tooltip';

const NOTE_PLACEHOLDER = /\[(image|code-ref|quote)-([a-z0-9-]+)]/g;

function formatNotePreview(text: string, attachments: ChatAttachment[], maxLength = 280): string {
  const byId = new Map(attachments.map((att) => [att.id, att]));
  const resolved = text.replace(NOTE_PLACEHOLDER, (_, kind: string, id: string) => {
    const att = byId.get(id);
    if (kind === 'code-ref') return att?.name || att?.path?.split(/[\\/]/).pop() || '';
    if (kind === 'quote') return att?.quote ? `"${att.quote}"` : '';
    if (kind === 'image') return '[image]';
    return '';
  }).trim();
  if (resolved.length <= maxLength) return resolved;
  return `${resolved.slice(0, maxLength).trimEnd()}…`;
}

/** Shows that a history conversation has notes or bookmarks, loading a short preview on hover. */
export function HistoryNotesIndicator({
  conversationId,
  projectPath,
}: {
  conversationId: string;
  projectPath: string;
}) {
  const [notes, setNotes] = useState<ConversationNotesPayload | null>(null);
  const unsubRef = useRef<(() => void) | null>(null);

  useEffect(() => () => { unsubRef.current?.(); }, []);

  const loadPreview = () => {
    unsubRef.current?.();
    unsubRef.current = ACPBridge.onConversationNotes((e) => {
      const payload = e.detail.payload;
      if (payload.conversationId !== conversationId || payload.storedBookmarkTargets) return;
      unsubRef.current?.();
      unsubRef.current = null;
      setNotes(payload);
    });
    ACPBridge.loadConversationNotes(conversationId, projectPath);
  };

  const text = notes ? formatNotePreview(notes.text ?? '', notes.attachments ?? []) : '';
  const bookmarkCount = notes?.bookmarks?.length ?? 0;
  const tooltipContent = text || bookmarkCount > 0 ? (
    <div className="flex flex-col gap-1.5 text-xs leading-relaxed">
      {text ? <div className="line-clamp-6 whitespace-pre-wrap break-words text-foreground">{text}</div> : null}
      {bookmarkCount > 0 ? (
        <div className={`text-foreground-secondary ${text ? 'border-t border-border pt-1.5' : ''}`}>
          {bookmarkCount} bookmark{bookmarkCount === 1 ? '' : 's'}
        </div>
      ) : null}
    </div>
  ) : null;

  return (
    <Tooltip content={tooltipContent} onShow={loadPreview} className="flex shrink-0">
      <span
        role="img"
        aria-label="Chat notes"
        className="-m-0.5 inline-flex items-center justify-center p-0.5 text-foreground-secondary hover:text-foreground relative -top-px"
      >
        <StickyNote className="h-3.5 w-3.5" aria-hidden="true" />
      </span>
    </Tooltip>
  );
}
