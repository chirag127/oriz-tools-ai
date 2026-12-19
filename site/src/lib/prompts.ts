// Pure helpers for the AI tools: prompt builders, reply cleanup, word diff, image URL.
// No network and no DOM here, so every function is unit-tested in tests/.

export type Role = 'system' | 'user';
export interface ContentPart {
  type: string;
  text?: string;
  [key: string]: unknown;
}
export interface Message {
  role: Role;
  content: string | ContentPart[];
}

/** Longest text a tool sends in one request. Free services cut off longer prompts. */
export const MAX_CHARS = 12000;

export interface TextCheck {
  ok: boolean;
  text: string;
  reason?: string;
}

/** Trims the input and rejects empty or too long text. */
export function checkText(raw: string, max = MAX_CHARS): TextCheck {
  const text = raw.replace(/\r\n/g, '\n').trim();
  if (!text) return { ok: false, text, reason: 'Type or paste some text first.' };
  if (text.length > max) {
    return { ok: false, text, reason: `The text has ${text.length} characters. The limit is ${max}.` };
  }
  return { ok: true, text };
}

const ONLY_RESULT = 'Reply with the result only. No preface, no notes, no quotation marks around it.';

// ---------- rewrite ----------

export const REWRITE_MODES = [
  {
    id: 'standard',
    label: 'Standard',
    instruction: 'Paraphrase the text in fresh words. Keep the meaning and the tone.',
  },
  { id: 'formal', label: 'Formal', instruction: 'Rewrite the text in a formal, professional tone.' },
  { id: 'casual', label: 'Casual', instruction: 'Rewrite the text in a relaxed, friendly tone.' },
  { id: 'shorter', label: 'Shorter', instruction: 'Rewrite the text so it is clearly shorter. Keep every key point.' },
  { id: 'longer', label: 'Longer', instruction: 'Expand the text with more detail. Do not invent facts.' },
  { id: 'simple', label: 'Simpler', instruction: 'Rewrite the text in plain, simple words a child could follow.' },
] as const;
export type RewriteMode = (typeof REWRITE_MODES)[number]['id'];

export function rewriteMessages(text: string, mode: RewriteMode = 'standard'): Message[] {
  const found = REWRITE_MODES.find(m => m.id === mode);
  if (!found) throw new Error(`Unknown rewrite mode: ${mode}`);
  return [
    {
      role: 'system',
      content: `You are a careful editor. ${found.instruction} Keep the language of the text. ${ONLY_RESULT}`,
    },
    { role: 'user', content: text },
  ];
}

// ---------- summarize ----------

export type SummaryLength = 'short' | 'medium' | 'long';
export type SummaryFormat = 'paragraph' | 'bullets';

const LENGTH_WORDS: Record<SummaryLength, string> = {
  short: 'about 2 sentences (under 50 words)',
  medium: 'about one short paragraph (under 120 words)',
  long: 'a detailed summary (under 250 words)',
};

export function summarizeMessages(
  text: string,
  length: SummaryLength = 'medium',
  format: SummaryFormat = 'paragraph',
): Message[] {
  const shape = format === 'bullets' ? 'a list of bullet points, one per line, each starting with "- "' : 'plain prose';
  return [
    {
      role: 'system',
      content: `You summarize text. Write ${LENGTH_WORDS[length]} as ${shape}. Use only facts that are in the text. Keep the language of the text. ${ONLY_RESULT}`,
    },
    { role: 'user', content: text },
  ];
}

/** The options Chrome's built-in Summarizer takes for the same choices. */
export function chromeSummaryOptions(length: SummaryLength, format: SummaryFormat) {
  return { type: format === 'bullets' ? ('key-points' as const) : ('tldr' as const), length };
}

// ---------- grammar ----------

export type Dialect = 'US' | 'UK' | 'Indian';

export function grammarMessages(text: string, dialect: Dialect = 'US'): Message[] {
  return [
    {
      role: 'system',
      content: `You are a proofreader. Fix spelling, grammar, punctuation and capitalization. Use ${dialect} English spelling when the text is English. Change as little as possible. Do not rephrase for style. Keep the language of the text. ${ONLY_RESULT}`,
    },
    { role: 'user', content: text },
  ];
}

export type DiffKind = 'same' | 'add' | 'del';
export interface DiffPart {
  kind: DiffKind;
  text: string;
}

/** Word-level diff (longest common subsequence). Whitespace between words is kept with the word before it. */
export function wordDiff(before: string, after: string): DiffPart[] {
  const a = before.match(/\S+\s*/g) ?? [];
  const b = after.match(/\S+\s*/g) ?? [];
  const norm = (s: string) => s.trim();
  const rows = a.length + 1;
  const cols = b.length + 1;
  const table = new Uint32Array(rows * cols);
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      table[i * cols + j] =
        norm(a[i] as string) === norm(b[j] as string)
          ? (table[(i + 1) * cols + j + 1] as number) + 1
          : Math.max(table[(i + 1) * cols + j] as number, table[i * cols + j + 1] as number);
    }
  }
  const parts: DiffPart[] = [];
  const push = (kind: DiffKind, text: string) => {
    const last = parts[parts.length - 1];
    if (last && last.kind === kind) last.text += text;
    else parts.push({ kind, text });
  };
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (norm(a[i] as string) === norm(b[j] as string)) {
      push('same', b[j] as string);
      i++;
      j++;
    } else if ((table[(i + 1) * cols + j] as number) >= (table[i * cols + j + 1] as number)) {
      push('del', a[i++] as string);
    } else {
      push('add', b[j++] as string);
    }
  }
  while (i < a.length) push('del', a[i++] as string);
  while (j < b.length) push('add', b[j++] as string);
  return parts;
}

/** How many words were removed or added. */
export function countChanges(parts: readonly DiffPart[]): { removed: number; added: number } {
  const words = (s: string) => (s.match(/\S+/g) ?? []).length;
  return {
    removed: parts.filter(p => p.kind === 'del').reduce((n, p) => n + words(p.text), 0),
    added: parts.filter(p => p.kind === 'add').reduce((n, p) => n + words(p.text), 0),
  };
}

// ---------- translate ----------

export interface Language {
  code: string;
  name: string;
}

export const LANGUAGES: readonly Language[] = [
  { code: 'en', name: 'English' },
  { code: 'hi', name: 'Hindi' },
  { code: 'bn', name: 'Bengali' },
  { code: 'ta', name: 'Tamil' },
  { code: 'te', name: 'Telugu' },
  { code: 'mr', name: 'Marathi' },
  { code: 'gu', name: 'Gujarati' },
  { code: 'kn', name: 'Kannada' },
  { code: 'ml', name: 'Malayalam' },
  { code: 'pa', name: 'Punjabi' },
  { code: 'ur', name: 'Urdu' },
  { code: 'es', name: 'Spanish' },
  { code: 'fr', name: 'French' },
  { code: 'de', name: 'German' },
  { code: 'it', name: 'Italian' },
  { code: 'pt', name: 'Portuguese' },
  { code: 'nl', name: 'Dutch' },
  { code: 'ru', name: 'Russian' },
  { code: 'ar', name: 'Arabic' },
  { code: 'tr', name: 'Turkish' },
  { code: 'zh', name: 'Chinese' },
  { code: 'ja', name: 'Japanese' },
  { code: 'ko', name: 'Korean' },
  { code: 'id', name: 'Indonesian' },
  { code: 'vi', name: 'Vietnamese' },
  { code: 'th', name: 'Thai' },
  { code: 'pl', name: 'Polish' },
  { code: 'uk', name: 'Ukrainian' },
  { code: 'sv', name: 'Swedish' },
];

export function languageName(code: string): string {
  const found = LANGUAGES.find(l => l.code === code);
  if (!found) throw new Error(`Unknown language code: ${code}`);
  return found.name;
}

/** `source` is a language code, or `auto` to let the model detect it. */
export function translateMessages(text: string, target: string, source = 'auto'): Message[] {
  const to = languageName(target);
  const from = source === 'auto' ? 'the source language (detect it)' : languageName(source);
  return [
    {
      role: 'system',
      content: `You are a translator. Translate the text from ${from} to ${to}. Keep names, numbers, line breaks and formatting. ${ONLY_RESULT}`,
    },
    { role: 'user', content: text },
  ];
}

// ---------- alt text ----------

export const ALT_TEXT_MAX = 125;

export function altTextMessages(imageUrl: string, context = ''): Message[] {
  const extra = context.trim() ? ` Page context: ${context.trim()}.` : '';
  return [
    {
      role: 'system',
      content: `You write alt text for images, for people who use screen readers. Describe what matters in one sentence under ${ALT_TEXT_MAX} characters. Do not start with "image of" or "picture of". Mention visible text in the image.${extra} ${ONLY_RESULT}`,
    },
    {
      role: 'user',
      content: [
        { type: 'text', text: 'Write the alt text for this image.' },
        { type: 'image_url', image_url: { url: imageUrl } },
      ],
    },
  ];
}

/** Cleans a model reply into usable alt text: one line, no label, no quotes, at most `max` characters. */
export function cleanAltText(reply: string, max = ALT_TEXT_MAX): string {
  let t = cleanReply(reply.trim().replace(/^alt(ernative)?\s*text\s*[:\-]\s*/i, ''))
    .replace(/^(an?\s+)?(image|picture|photo|photograph)\s+(of|showing)\s+/i, '')
    .replace(/\s*\n+\s*/g, ' ')
    .trim();
  if (t) t = t.charAt(0).toUpperCase() + t.slice(1);
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > max * 0.5 ? cut.slice(0, space) : cut).replace(/[\s,;:.-]+$/, '')}…`;
}

// ---------- shared reply cleanup ----------

/** Removes a code fence or wrapping quotes the model added around its answer. */
export function cleanReply(reply: string): string {
  let t = reply.trim();
  const fence = t.match(/^```[a-zA-Z]*\n([\s\S]*?)\n?```$/);
  if (fence) t = (fence[1] as string).trim();
  const quoted = t.match(/^(["'“”‘’])([\s\S]*)(["'“”‘’])$/);
  if (quoted && !(quoted[2] as string).match(/["“”]/)) t = (quoted[2] as string).trim();
  return t;
}

// ---------- image generate ----------

export const IMAGE_SIZES = [
  { id: 'square', label: 'Square 1024 x 1024', width: 1024, height: 1024 },
  { id: 'landscape', label: 'Landscape 1344 x 768', width: 1344, height: 768 },
  { id: 'portrait', label: 'Portrait 768 x 1344', width: 768, height: 1344 },
  { id: 'small', label: 'Small 512 x 512', width: 512, height: 512 },
] as const;
export type ImageSizeId = (typeof IMAGE_SIZES)[number]['id'];

export const IMAGE_STYLES = [
  { id: 'none', label: 'None', suffix: '' },
  { id: 'photo', label: 'Photo', suffix: ', realistic photo, natural light, high detail' },
  { id: 'illustration', label: 'Illustration', suffix: ', digital illustration, clean shapes, vivid colors' },
  { id: 'watercolor', label: 'Watercolor', suffix: ', soft watercolor painting' },
  { id: 'pixel', label: 'Pixel art', suffix: ', pixel art, 16-bit' },
  { id: 'sketch', label: 'Pencil sketch', suffix: ', pencil sketch, hand drawn' },
] as const;
export type ImageStyleId = (typeof IMAGE_STYLES)[number]['id'];

export const IMAGE_ENDPOINT = 'https://image.pollinations.ai/prompt';

export interface ImageOptions {
  size?: ImageSizeId;
  style?: ImageStyleId;
  seed?: number;
}

/** Builds the Pollinations image URL. The browser loads it directly; there is no server of ours. */
export function imageUrl(prompt: string, opts: ImageOptions = {}): string {
  const clean = prompt.replace(/\s+/g, ' ').trim();
  if (!clean) throw new Error('Describe the image first.');
  if (clean.length > 1000) throw new Error('Keep the description under 1000 characters.');
  const size = IMAGE_SIZES.find(s => s.id === (opts.size ?? 'square'));
  const style = IMAGE_STYLES.find(s => s.id === (opts.style ?? 'none'));
  if (!size || !style) throw new Error('Unknown image size or style.');
  const params = new URLSearchParams({
    width: String(size.width),
    height: String(size.height),
    nologo: 'true',
    model: 'flux',
    safe: 'true',
  });
  if (opts.seed !== undefined) params.set('seed', String(Math.trunc(opts.seed)));
  return `${IMAGE_ENDPOINT}/${encodeURIComponent(clean + style.suffix)}?${params.toString()}`;
}

/** Scales a width and height so the longer side is at most `max`. Never scales up. */
export function fitWithin(width: number, height: number, max: number): { width: number; height: number } {
  if (width <= 0 || height <= 0) throw new Error('Image has no size.');
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}
