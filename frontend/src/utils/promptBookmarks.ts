import type { Message } from '../types/chat';

const PROMPT_TARGET_PATTERN = /^#([1-9]\d*)$/;

export function parsePromptTarget(value: string): number | null {
  const match = value.trim().match(PROMPT_TARGET_PATTERN);
  if (!match) return null;
  const parsed = Number(match[1]);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

/** Single-line preview of a user prompt for tooltips and bookmark titles. */
export function promptPreview(message: Message, maxLength = 160): string {
  const blocks = message.blocks?.length ? message.blocks : message.contentBlocks;
  let text = message.content.slice(0, maxLength + 1);
  if (blocks?.length) {
    text = '';
    for (const block of blocks) {
      const part = block.type === 'text' ? block.text : block.type === 'quote' ? ` "${block.quote}" `
        : block.type === 'image' ? ' [image] ' : '';
      text += part.slice(0, maxLength + 1 - text.length);
      if (text.length > maxLength) break;
    }
  }
  const preview = text.slice(0, maxLength).replace(/\s+/g, ' ').trim();
  if (preview || !blocks?.length) return preview + (text.length > maxLength ? '…' : '');
  const attachment = blocks.find((block) => block.type === 'file' || block.type === 'code_ref');
  if (attachment?.type === 'file' || attachment?.type === 'code_ref') return attachment.name;
  return 'Attachment';
}

/** Formats `#12 · <prompt preview>` for a prompt bookmark title. */
export function promptBookmarkTitle(promptNumber: number, message?: Message): string {
  const tag = `#${promptNumber}`;
  if (!message) return tag;
  const preview = promptPreview(message, 80);
  return preview ? `${tag} · ${preview}` : tag;
}

export function createBookmarkId(): string {
  return crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
