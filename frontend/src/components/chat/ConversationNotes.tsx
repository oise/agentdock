import { useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type { ConversationNotesController } from '../../hooks/useConversationNotes';
import { openFile } from '../../utils/openFile';
import { ChatInputEditor } from './input/ChatInputEditor';

const NOTES_MIN_HEIGHT = 100;
const NOTES_DEFAULT_HEIGHT = 220;

export function ConversationNotes({
  conversationId,
  notes,
  onImageClick,
}: {
  conversationId: string;
  notes: ConversationNotesController;
  onImageClick: (src: string) => void;
}) {
  const editorContainerRef = useRef<HTMLDivElement>(null);
  const stopResizingRef = useRef<(() => void) | null>(null);
  const [height, setHeight] = useState(NOTES_DEFAULT_HEIGHT);
  const [resizing, setResizing] = useState(false);

  const startResizing = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    const startY = event.clientY;
    const startHeight = height;
    setResizing(true);
    document.body.style.cursor = 'row-resize';
    document.body.style.userSelect = 'none';

    const onMove = (ev: PointerEvent) => {
      setHeight(Math.max(NOTES_MIN_HEIGHT, Math.min(startHeight + ev.clientY - startY, Math.max(NOTES_MIN_HEIGHT, window.innerHeight - 120))));
    };
    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', cleanup);
      window.removeEventListener('pointercancel', cleanup);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      setResizing(false);
      stopResizingRef.current = null;
    };
    stopResizingRef.current = cleanup;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', cleanup);
    window.addEventListener('pointercancel', cleanup);
  };

  const flushRef = useRef(notes.flush);
  flushRef.current = notes.flush;

  useEffect(() => () => {
    stopResizingRef.current?.();
    flushRef.current();
  }, []);

  return (
    <div className="flex flex-col gap-2">
      <div className="text-ide-small text-foreground-secondary">Notes</div>
      <div
        style={{ height: `${height}px` }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) notes.flush();
        }}
        className={`relative flex flex-col rounded-[4px] border border-border bg-background-secondary
          focus-within:border-[var(--ide-Button-default-focusColor)]
          ${resizing ? 'border-b-[var(--ide-Button-default-focusColor)]' : ''}`}
      >
        <ChatInputEditor
          conversationId={`notes-${conversationId}`}
          composerRevision={0}
          editorContainerRef={editorContainerRef}
          inputValue={notes.text}
          composerLoadRevision={notes.loadRevision}
          attachments={notes.attachments}
          sendMode="enter"
          isActive={false}
          isDragOver={false}
          isSlashMenuOpen={false}
          inlineOnly
          onInputChange={notes.setText}
          onAttachmentsChange={notes.setAttachments}
          onImageClick={onImageClick}
          onOpenFile={openFile}
          placeholder="Add notes..."
        />
        <div
          role="separator"
          aria-label="Resize notes"
          aria-orientation="horizontal"
          onPointerDown={startResizing}
          className="absolute -bottom-px inset-x-0 translate-y-1/2 h-3 z-10 cursor-row-resize select-none"
        />
      </div>
    </div>
  );
}
