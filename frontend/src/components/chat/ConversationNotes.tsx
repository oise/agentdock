import { useEffect, useRef } from 'react';
import type { ConversationNotesController } from '../../hooks/useConversationNotes';
import { openFile } from '../../utils/openFile';
import { ChatInputEditor } from './input/ChatInputEditor';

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
  const flushRef = useRef(notes.flush);
  flushRef.current = notes.flush;

  useEffect(() => () => flushRef.current(), []);

  return (
    // Fills the height left below the other sections; `min-h-0`: a longer text scrolls in the editor, not the sidebar.
    <div
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) notes.flush();
      }}
      className="flex min-h-0 flex-[1_0_160px] flex-col"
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
        compact
        onInputChange={notes.setText}
        onAttachmentsChange={notes.setAttachments}
        onImageClick={onImageClick}
        onOpenFile={openFile}
        placeholder="Write chat notes..."
      />
    </div>
  );
}
