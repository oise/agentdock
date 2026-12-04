import { memo, useEffect, useState } from 'react';
import type { ClipboardEvent as ReactClipboardEvent } from 'react';
import { Copy, EllipsisVertical, FileText, Globe, ImageOff, MessageSquare, Pencil, Plus, Trash2, X } from 'lucide-react';
import type { ConversationNotesController } from '../../hooks/useConversationNotes';
import type { ConversationBookmark, Message } from '../../types/chat';
import { ACPBridge } from '../../utils/bridge';
import { parseLocalFileTarget } from '../../utils/linkClicks';
import { openFile } from '../../utils/openFile';
import { createBookmarkId, parsePromptTarget, promptBookmarkTitle } from '../../utils/promptBookmarks';
import { imageDataSrc } from '../../utils/toolCallImages';
import { rowFocusClassName } from '../tabbar/rows';
import { useTabReordering } from '../tabbar/useTabReordering';
import { Button } from '../ui/Button';
import { FormDialog } from '../ui/FormDialog';
import { PopupMenu, popupMenuActions } from '../ui/PopupMenu';
import { Radio } from '../ui/Radio';
import { Tooltip } from './shared/Tooltip';

interface BookmarkFormState {
  id: string | null;
  target: string;
  title: string;
  openIn: 'ide' | 'browser';
}

const isWebUrl = (value: string) => /^https?:\/\//i.test(value.trim());

function bookmarkLabel(bookmark: ConversationBookmark, prompts: Message[]): string {
  const title = bookmark.title.trim();
  if (title) return title;
  if (bookmark.kind === 'url') return bookmark.target;
  if (bookmark.kind === 'prompt') {
    const promptNumber = parsePromptTarget(bookmark.target);
    return promptNumber !== null ? promptBookmarkTitle(promptNumber, prompts[promptNumber - 1]) : bookmark.target;
  }
  const parsed = parseLocalFileTarget(bookmark.target);
  const raw = (parsed?.path ?? bookmark.target.trim()).replace(/[\\/]+$/, '');
  const name = raw.split(/[\\/]/).pop() || raw;
  return parsed?.line !== undefined ? `${name}:${parsed.line + 1}` : name;
}

function openBookmark(bookmark: ConversationBookmark, onOpenPrompt: (promptNumber: number) => void) {
  if (bookmark.kind === 'url') {
    window.__openUrl?.(bookmark.target);
    return;
  }
  if (bookmark.kind === 'prompt') {
    const promptNumber = parsePromptTarget(bookmark.target);
    if (promptNumber !== null) onOpenPrompt(promptNumber);
    return;
  }
  const parsed = parseLocalFileTarget(bookmark.target);
  openFile(parsed?.path ?? bookmark.target, parsed?.line, bookmark.openIn === 'browser');
}

export function ConversationBookmarks({
  notes,
  prompts,
  onOpenPrompt,
  onOpenImage,
}: {
  notes: ConversationNotesController;
  prompts: Message[];
  onOpenPrompt: (promptNumber: number) => void;
  onOpenImage: (src: string) => void;
}) {
  const [form, setForm] = useState<BookmarkFormState | null>(null);
  const linkBookmarks = notes.bookmarks.filter((item) => item.kind !== 'image');
  const imageBookmarks = notes.bookmarks.filter((item) => item.kind === 'image');

  const reorder = (draggedId: string, targetId: string, position: 'before' | 'after') => {
    const sourceIndex = notes.bookmarks.findIndex((item) => item.id === draggedId);
    if (sourceIndex < 0) return;
    const next = [...notes.bookmarks];
    const [moved] = next.splice(sourceIndex, 1);
    const targetIndex = next.findIndex((item) => item.id === targetId);
    if (targetIndex < 0) return;
    next.splice(position === 'before' ? targetIndex : targetIndex + 1, 0, moved);
    notes.setBookmarks(next);
  };

  const { listRef, dropTarget, startReordering, shouldSuppressClick } = useTabReordering('vertical', reorder);

  const trimmedTarget = form?.target.trim() ?? '';
  const webUrl = isWebUrl(trimmedTarget);
  const isPromptLink = !webUrl && parsePromptTarget(trimmedTarget) !== null;
  const isLocalFile = !webUrl && !isPromptLink && parseLocalFileTarget(trimmedTarget) !== null;

  const submitForm = () => {
    if (!form || !trimmedTarget) return;
    const kind: ConversationBookmark['kind'] = webUrl ? 'url' : isPromptLink ? 'prompt' : 'file';
    const data: Omit<ConversationBookmark, 'id'> = {
      kind,
      target: trimmedTarget,
      title: form.title.trim(),
      openIn: kind === 'file' ? form.openIn : undefined,
    };
    if (form.id) {
      notes.setBookmarks(notes.bookmarks.map((item) => (item.id === form.id ? { id: form.id, ...data } : item)));
    } else {
      notes.setBookmarks([...notes.bookmarks, { id: createBookmarkId(), ...data }]);
    }
    setForm(null);
  };

  const handleDelete = (id: string) => {
    notes.setBookmarks(notes.bookmarks.filter((item) => item.id !== id));
    if (form?.id === id) setForm(null);
  };

  const handleImagePaste = (event: ReactClipboardEvent, closeDialog = false) => {
    if (event.clipboardData?.getData('text/plain')) return;
    const files = Array.from(event.clipboardData?.items || [])
      .filter((item) => item.type.startsWith('image/'))
      .map((item) => item.getAsFile())
      .filter((file): file is File => file !== null);
    if (files.length === 0) return;

    event.preventDefault();
    event.stopPropagation();
    Promise.all(files.map((file) => new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    }))).then((urls) => {
      const added = urls.flatMap((target): ConversationBookmark[] =>
        target ? [{ id: createBookmarkId(), kind: 'image', title: '', target }] : []);
      if (added.length === 0) return;
      notes.setBookmarks((prev) => [...prev, ...added]);
    });
    if (closeDialog) setForm(null);
  };

  return (
    <div tabIndex={-1} onPaste={(event) => { if (!form) handleImagePaste(event); }} className="flex flex-col gap-2 outline-none">
      <div className="flex items-center justify-between">
        <span className="text-ide-small text-foreground-secondary">Bookmarks</span>
        <button
          type="button"
          onClick={() => setForm({ id: null, target: '', title: '', openIn: 'ide' })}
          className={`flex h-5 w-5 items-center justify-center rounded-[4px] text-foreground-secondary hover:bg-hover hover:text-foreground ${rowFocusClassName}`}
          aria-label="Add bookmark"
        >
          <Plus size={14} aria-hidden="true" />
        </button>
      </div>

      {notes.bookmarks.length === 0 ? (
        <div className="text-ide-small text-foreground-secondary">Save links, files, or #prompts for quick access.</div>
      ) : (
        <>
          {linkBookmarks.length > 0 && (
            <div ref={listRef} className="flex flex-col gap-0.5">
              {linkBookmarks.map((bookmark) => (
                <div
                  key={bookmark.id}
                  data-reorder-tab-id={bookmark.id}
                  onPointerDown={(event) => startReordering(bookmark.id, event)}
                  className="group relative flex items-stretch rounded-[4px] text-ide-small text-foreground reveal:bg-hover select-none"
                >
                  {dropTarget?.id === bookmark.id && dropTarget.position === 'before' && (
                    <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-10 h-px bg-primary" />
                  )}
                  {dropTarget?.id === bookmark.id && dropTarget.position === 'after' && (
                    <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-px bg-primary" />
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (!shouldSuppressClick(bookmark.id)) openBookmark(bookmark, onOpenPrompt);
                    }}
                    className={`flex min-w-0 flex-1 items-center gap-1.5 px-1.5 py-1 text-left ${rowFocusClassName}`}
                  >
                    {bookmark.kind === 'url'
                      ? <Globe size={13} className="shrink-0 text-foreground-secondary" aria-hidden="true" />
                      : bookmark.kind === 'prompt'
                        ? <MessageSquare size={13} className="shrink-0 text-foreground-secondary" aria-hidden="true" />
                        : <FileText size={13} className="shrink-0 text-foreground-secondary" aria-hidden="true" />}
                    <span className="min-w-0 truncate">{bookmarkLabel(bookmark, prompts)}</span>
                  </button>
                  <div
                    className="flex w-0 shrink-0 overflow-hidden opacity-0 pointer-events-none group-reveal:w-6 group-reveal:opacity-100 group-reveal:pointer-events-auto"
                    onPointerDown={(event) => event.stopPropagation()}
                  >
                    <PopupMenu
                      renderTrigger={(trigger) => (
                        <button
                          type="button"
                          aria-label="Bookmark actions"
                          {...trigger}
                          onClick={(event) => {
                            event.stopPropagation();
                            trigger.onClick();
                          }}
                          className={`flex w-6 shrink-0 items-center justify-center rounded-[4px] text-foreground-secondary hover:text-foreground ${rowFocusClassName}`}
                        >
                          <EllipsisVertical size={14} aria-hidden="true" />
                        </button>
                      )}
                    >
                      {popupMenuActions([
                        {
                          label: 'Copy',
                          icon: <Copy size={13} aria-hidden="true" />,
                          onClick: () => { navigator.clipboard?.writeText(bookmark.target).catch(() => {}); },
                        },
                        {
                          label: 'Edit',
                          icon: <Pencil size={13} aria-hidden="true" />,
                          onClick: () => setForm({
                            id: bookmark.id,
                            target: bookmark.target,
                            title: bookmark.title,
                            openIn: bookmark.openIn ?? 'ide',
                          }),
                        },
                        {
                          label: 'Delete',
                          icon: <Trash2 size={13} aria-hidden="true" />,
                          onClick: () => handleDelete(bookmark.id),
                        },
                      ], true)}
                    </PopupMenu>
                  </div>
                </div>
              ))}
            </div>
          )}

          {imageBookmarks.length > 0 && (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(52px,1fr))] gap-1.5 max-h-40 overflow-y-auto">
              {imageBookmarks.map((bookmark) => (
                <div
                  key={bookmark.id}
                  className="group relative aspect-square overflow-hidden rounded-[4px] border border-border bg-background-secondary"
                >
                  <BookmarkedImage target={bookmark.target} onOpen={onOpenImage} />
                  <Tooltip content="Remove bookmark" variant="minimal" className="absolute right-0.5 top-0.5">
                    <button
                      type="button"
                      aria-label="Remove bookmarked image"
                      onClick={(event) => {
                        event.stopPropagation();
                        handleDelete(bookmark.id);
                      }}
                      className={`flex h-4 w-4 items-center justify-center rounded-[3px]
                        bg-secondary text-foreground-secondary opacity-0 transition-opacity
                        hover:bg-hover hover:text-foreground group-reveal:opacity-100 ${rowFocusClassName}`}
                    >
                      <X size={11} aria-hidden="true" />
                    </button>
                  </Tooltip>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <FormDialog
        isOpen={form !== null}
        title={form?.id ? 'Edit Bookmark' : 'New Bookmark'}
        onClose={() => setForm(null)}
        footer={(
          <>
            <Button onClick={submitForm} disabled={!trimmedTarget} variant="primary">Save</Button>
            <Button onClick={() => setForm(null)} variant="secondary">Cancel</Button>
          </>
        )}
      >
        {form && (
          <div
            className="flex flex-col gap-3"
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                submitForm();
              }
            }}
          >
            <div className="grid grid-cols-[72px_minmax(0,1fr)] items-center gap-2 section-medium:grid-cols-1 section-medium:gap-1">
              <span className="text-foreground-secondary">Link <span className="text-error" aria-hidden="true">*</span></span>
              <input
                name="bookmark-target"
                data-autofocus="true"
                value={form.target}
                onChange={(event) => setForm({ ...form, target: event.target.value })}
                onPaste={(event) => { if (!form.id) handleImagePaste(event, true); }}
                placeholder={form.id ? 'URL, file path, or #prompt' : 'URL, file path, #prompt, or paste image'}
                required
                aria-required="true"
              />
            </div>

            <div className="grid grid-cols-[72px_minmax(0,1fr)] items-center gap-2 section-medium:grid-cols-1 section-medium:gap-1">
              <span className="text-foreground-secondary">Title</span>
              <input
                name="bookmark-title"
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                placeholder="Optional"
              />
            </div>

            {isLocalFile && (
              <div className="grid grid-cols-[72px_minmax(0,1fr)] items-center gap-2 section-medium:grid-cols-1 section-medium:gap-1">
                <span className="text-foreground-secondary">Open with</span>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <label className="inline-flex cursor-pointer items-center gap-1.5">
                    <Radio name="bookmark-open-in" checked={form.openIn === 'ide'} onCheckedChange={() => setForm({ ...form, openIn: 'ide' })} />
                    <span>IDE</span>
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5">
                    <Radio name="bookmark-open-in" checked={form.openIn === 'browser'} onCheckedChange={() => setForm({ ...form, openIn: 'browser' })} />
                    <span>Browser</span>
                  </label>
                </div>
              </div>
            )}
          </div>
        )}
      </FormDialog>
    </div>
  );
}

const BookmarkedImage = memo(function BookmarkedImage({
  target,
  onOpen,
}: {
  target: string;
  onOpen: (src: string) => void;
}) {
  // undefined = loading, null = missing, string = ready.
  const [src, setSrc] = useState<string | null | undefined>(() => (target.startsWith('data:') ? target : undefined));

  useEffect(() => {
    if (src !== undefined) return;
    let active = true;
    ACPBridge.requestStoredImage(target).then((data) => {
      if (!active) return;
      const ext = target.split('.').pop()?.toLowerCase();
      const mime = ext === 'jpg' ? 'image/jpeg' : ext === 'gif' ? 'image/gif' : ext === 'webp' ? 'image/webp' : 'image/png';
      setSrc(data ? imageDataSrc(data, mime) : null);
    });
    return () => { active = false; };
  }, [target, src]);

  if (src === null) {
    return (
      <Tooltip content="Image unavailable" variant="minimal" className="flex h-full w-full">
        <div className="flex h-full w-full items-center justify-center text-foreground-secondary">
          <ImageOff size={15} aria-hidden="true" />
        </div>
      </Tooltip>
    );
  }
  if (!src) return null;
  return (
    <button
      type="button"
      onClick={() => onOpen(src)}
      aria-label="Open bookmarked image"
      className={`block h-full w-full cursor-zoom-in ${rowFocusClassName}`}
    >
      <img src={src} alt="" loading="lazy" className="h-full w-full object-cover transition-opacity group-hover:opacity-90" />
    </button>
  );
});
