import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChatAttachment, ConversationBookmark } from '../types/chat';
import { ACPBridge } from '../utils/bridge';

export type BookmarksUpdate = ConversationBookmark[] | ((prev: ConversationBookmark[]) => ConversationBookmark[]);

export interface ConversationNotesController {
  text: string;
  attachments: ChatAttachment[];
  bookmarks: ConversationBookmark[];
  loadRevision: number;
  dirty: boolean;
  persisted: boolean;
  setText: (text: string) => void;
  setAttachments: (attachments: ChatAttachment[]) => void;
  setBookmarks: (bookmarks: BookmarksUpdate) => void;
  flush: () => void;
}

export function useConversationNotes({
  conversationId,
  projectPath,
  hasCompletedPrompt,
  restoredNotes,
}: {
  conversationId: string;
  projectPath?: string;
  hasCompletedPrompt: boolean;
  restoredNotes?: {
    notesText?: string;
    notesAttachments?: ChatAttachment[];
    notesBookmarks?: ConversationBookmark[];
    notesDirty?: boolean;
    notesPersisted?: boolean;
  };
}): ConversationNotesController {
  const initialDirty = Boolean(restoredNotes?.notesDirty);
  // loadRevision starts at 1 so LoadComposerDraftPlugin restores notes whenever the sidebar portal remounts.
  const [state, setState] = useState({
    text: initialDirty ? (restoredNotes?.notesText ?? '') : '',
    attachments: initialDirty ? (restoredNotes?.notesAttachments ?? []) : ([] as ChatAttachment[]),
    bookmarks: initialDirty ? (restoredNotes?.notesBookmarks ?? []) : ([] as ConversationBookmark[]),
    dirty: initialDirty,
    loadedPersisted: Boolean(restoredNotes?.notesPersisted),
    loadRevision: 1,
  });
  const persisted = hasCompletedPrompt || state.loadedPersisted;
  const ref = useRef({ ...state, persisted, bookmarksDirty: initialDirty });
  ref.current.persisted = persisted;

  const flushSave = useCallback(() => {
    if (!ref.current.dirty || !ref.current.persisted) return;
    const inline = ref.current.attachments.filter((item) => item.isInline !== false);
    const bookmarksToSave = ref.current.bookmarksDirty ? ref.current.bookmarks : undefined;
    ACPBridge.saveConversationNotes(conversationId, ref.current.text, inline, bookmarksToSave, projectPath);
    ref.current.dirty = false;
    ref.current.bookmarksDirty = false;
    setState((prev) => (prev.dirty ? { ...prev, dirty: false } : prev));
  }, [conversationId, projectPath]);

  const update = useCallback((
    patch: Partial<{ text: string; attachments: ChatAttachment[]; bookmarks: ConversationBookmark[] }>,
    immediate = false,
  ) => {
    Object.assign(ref.current, patch, { dirty: true });
    if ('bookmarks' in patch) ref.current.bookmarksDirty = true;
    setState((prev) => ({ ...prev, ...patch, dirty: true }));
    if (immediate) flushSave();
  }, [flushSave]);

  const setText = useCallback((text: string) => {
    if (text !== ref.current.text) update({ text });
  }, [update]);

  const setAttachments = useCallback((attachments: ChatAttachment[]) => update({ attachments }), [update]);

  const setBookmarks = useCallback((next: BookmarksUpdate) => {
    update({ bookmarks: typeof next === 'function' ? next(ref.current.bookmarks) : next }, true);
  }, [update]);

  useEffect(() => {
    if (hasCompletedPrompt && ref.current.dirty) flushSave();
  }, [hasCompletedPrompt, flushSave]);

  useEffect(() => {
    const unsub = ACPBridge.onConversationNotes((e) => {
      const payload = e.detail.payload;
      if (payload.conversationId !== conversationId) return;
      if (payload.storedBookmarkTargets) {
        const targets = payload.storedBookmarkTargets;
        let changed = false;
        const merged = ref.current.bookmarks.map((item) => {
          const stored = item.kind === 'image' && item.target.startsWith('data:') ? targets[item.id] : undefined;
          if (!stored) return item;
          changed = true;
          return { ...item, target: stored };
        });
        if (!changed) return;
        ref.current.bookmarks = merged;
        setState((prev) => ({ ...prev, bookmarks: merged }));
        return;
      }
      if (payload.updatedBookmarks) {
        const nextBookmarks = payload.updatedBookmarks;
        ref.current.bookmarks = nextBookmarks;
        ref.current.bookmarksDirty = false;
        if (nextBookmarks.length > 0) ref.current.persisted = true;
        setState((prev) => ({
          ...prev,
          bookmarks: nextBookmarks,
          loadedPersisted: prev.loadedPersisted || nextBookmarks.length > 0,
        }));
        return;
      }
      if (ref.current.dirty) return;
      const text = payload.text ?? '';
      const attachments = payload.attachments ?? [];
      const bookmarks = payload.bookmarks ?? [];
      const hasStoredNotes = Boolean(text || attachments.length > 0 || bookmarks.length > 0);
      if (hasStoredNotes) ref.current.persisted = true;
      if (
        text === ref.current.text &&
        JSON.stringify(attachments) === JSON.stringify(ref.current.attachments) &&
        JSON.stringify(bookmarks) === JSON.stringify(ref.current.bookmarks)
      ) {
        if (hasStoredNotes) setState((prev) => (prev.loadedPersisted ? prev : { ...prev, loadedPersisted: true }));
        return;
      }
      ref.current.text = text;
      ref.current.attachments = attachments;
      ref.current.bookmarks = bookmarks;
      setState((prev) => ({
        ...prev,
        text,
        attachments,
        bookmarks,
        loadedPersisted: prev.loadedPersisted || hasStoredNotes,
        loadRevision: prev.loadRevision + 1,
      }));
    });
    if (ref.current.dirty) flushSave();
    else ACPBridge.loadConversationNotes(conversationId, projectPath);
    window.addEventListener('blur', flushSave);
    window.addEventListener('pagehide', flushSave);
    return () => {
      unsub();
      window.removeEventListener('blur', flushSave);
      window.removeEventListener('pagehide', flushSave);
      flushSave();
    };
  }, [conversationId, projectPath, flushSave]);

  return {
    text: state.text,
    attachments: state.attachments,
    bookmarks: state.bookmarks,
    loadRevision: state.loadRevision,
    dirty: state.dirty,
    persisted,
    setText,
    setAttachments,
    setBookmarks,
    flush: flushSave,
  };
}
