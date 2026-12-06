/// <reference types="vite/client" />
import markdownCss from '../styles/markdown.css?inline';
import exportCss from '../styles/export.css?inline';
import { markdownHtml } from '../components/chat/MarkdownMessage';
import type { Message, PlanBlock, RichContentBlock } from '../types/chat';
import { storedImageUrl } from './imageUrls';
import { imageDataSrc } from './toolCallImages';

const EXPORT_EVENT = 'agent-dock-export-chat';

/** Asks the open chat [conversationId] to save itself as an HTML file titled [title]. */
export function requestConversationExport(conversationId: string, title: string): void {
  window.dispatchEvent(new CustomEvent(EXPORT_EVENT, { detail: { conversationId, title } }));
}

/** Calls [onExport] with the title whenever the chat [conversationId] is asked to export itself; returns the unsubscribe. */
export function listenForConversationExport(conversationId: string, onExport: (title: string) => void): () => void {
  const listener = (event: Event) => {
    const detail = (event as CustomEvent<{ conversationId: string; title: string }>).detail;
    if (detail.conversationId === conversationId) onExport(detail.title);
  };
  window.addEventListener(EXPORT_EVENT, listener);
  return () => window.removeEventListener(EXPORT_EVENT, listener);
}

/**
 * Saves the conversation as one HTML file readable outside the IDE: the prompts and the replies without tool calls
 * and thinking, with the images in the file, in the current theme and content width, printed in light colors.
 */
export async function exportConversationHtml(title: string, messages: Message[]): Promise<void> {
  const body = messages.map(messageHtml).filter(Boolean).join('\n');
  const doc = new DOMParser().parseFromString(`<!DOCTYPE html><html><head><meta charset="utf-8">
<title>${escapeHtml(title)}</title><style>${themeVariables()}\n${markdownCss}\n${exportCss}</style></head>
<body><h1 class="title">${escapeHtml(title)}</h1>\n${body}</body></html>`, 'text/html');
  await embedImages(doc);
  saveHtmlFile(`${fileName(title)}.html`, `<!DOCTYPE html>\n${doc.documentElement.outerHTML}`);
}

// The page's CSS variables: the IDE theme's colors and fonts and the chosen content width (not Tailwind's own).
function themeVariables(): string {
  const style = getComputedStyle(document.documentElement);
  const variables = Array.from(style).filter((name) => name.startsWith('--') && !name.startsWith('--tw-'));
  return `:root {\n${variables.map((name) => `${name}: ${style.getPropertyValue(name).trim()};`).join('\n')}\n}`;
}

function messageHtml(message: Message): string {
  const user = message.role === 'user';
  const blocks = user ? message.blocks : message.contentBlocks?.length ? message.contentBlocks : message.blocks;
  const content = blocks?.length
    ? (user ? userContentHtml(blocks) : blocks.map(assistantBlockHtml).join(''))
    : message.content.trim() && (user ? bubble(escapeHtml(message.content)) : markdownBody(message.content));
  if (!content) return '';
  return `<div class="message"><div class="role">${escapeHtml(user ? 'User' : message.agentName || 'Assistant')}</div>${content}</div>`;
}

// The prompt's text with its references, quotes and images among it, as the chat shows them.
function userContentHtml(blocks: RichContentBlock[]): string {
  const parts = blocks.map((block) => {
    switch (block.type) {
      case 'text': return escapeHtml(block.text);
      case 'code_ref': return `<code>${escapeHtml(codeReference(block.path, block.startLine, block.endLine))}</code>`;
      case 'quote': return `<blockquote>${escapeHtml(block.quote)}</blockquote>`;
      case 'image': return block.data ? imageHtml(imageDataSrc(block.data, block.mimeType))
        : block.storedImage ? imageHtml(storedImageUrl(block.storedImage)) : '';
      case 'file': return block.data && block.mimeType.startsWith('image/') ? imageHtml(imageDataSrc(block.data, block.mimeType))
        : `<code>${escapeHtml(block.path || block.name)}</code>`;
      default: return '';
    }
  }).join('');
  const plans = blocks.map((block) => (block.type === 'plan' ? planHtml(block) : '')).join('');
  return (parts.trim() ? bubble(parts) : '') + plans;
}

function assistantBlockHtml(block: RichContentBlock): string {
  switch (block.type) {
    case 'text': return block.text.trim() ? markdownBody(block.text) : '';
    case 'elicitation_answer': return bubble(block.answers?.length
      ? block.answers.map(({ question, answer }) => `<span class="question">${escapeHtml(question)}</span>\n${escapeHtml(answer)}`)
        .join('\n\n')
      : escapeHtml(block.text));
    case 'steering_prompt': return userContentHtml(block.blocks);
    case 'plan': return planHtml(block);
    case 'image': return block.data ? imageHtml(imageDataSrc(block.data, block.mimeType)) : '';
    default: return '';
  }
}

const PLAN_MARKS: Record<string, string> = { completed: '✓', in_progress: '▸', cancelled: '✗', failed: '✗' };

function planHtml(block: PlanBlock): string {
  if (!block.entries?.length) return '';
  const items = block.entries.map((entry) => `<li>${PLAN_MARKS[entry.status] ?? '○'} ${escapeHtml(entry.content)}</li>`);
  return `<ul class="plan">${items.join('')}</ul>`;
}

const bubble = (html: string) => `<div class="bubble">${html}</div>`;
const markdownBody = (markdown: string) => `<div class="markdown-body">${markdownHtml(markdown)}</div>`;
const imageHtml = (src: string) => `<img src="${escapeHtml(src)}" alt="">`;

function codeReference(path: string, startLine?: number, endLine?: number): string {
  if (!startLine) return path;
  return !endLine || endLine === startLine ? `${path}:${startLine}` : `${path}:${startLine}-${endLine}`;
}

/**
 * Puts each image's data in the file, leaving out those that cannot be read; an image from another host, which the chat
 * shows only on a click, becomes a link.
 */
async function embedImages(doc: Document): Promise<void> {
  doc.querySelectorAll('button.markdown-remote-image').forEach((button) => {
    const src = button.getAttribute('data-remote-image-src') ?? '';
    const link = doc.createElement('a');
    link.href = src;
    link.textContent = src;
    button.replaceWith(link);
  });
  await Promise.all(Array.from(doc.querySelectorAll('img'), async (img) => {
    const src = img.getAttribute('src') ?? '';
    if (src.startsWith('data:')) return;
    const data = await fetchDataUrl(src);
    if (data) img.setAttribute('src', data);
    else img.remove();
  }));
}

async function fetchDataUrl(src: string): Promise<string | null> {
  try {
    const response = await fetch(src);
    if (!response.ok) return null;
    const blob = await response.blob();
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

// The IDE asks where to save the file; a web browser downloads it.
function saveHtmlFile(name: string, html: string): void {
  if (window.__saveHtmlFile) {
    window.__saveHtmlFile(JSON.stringify({ name, html }));
    return;
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
}

function fileName(title: string): string {
  return title.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').trim() || 'Chat';
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
