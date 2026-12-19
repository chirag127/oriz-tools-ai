// Pure helpers for the writing assistant, headline ideas and image prompt help.
// Ported from oriz-apps-oriz-text (lib/text/writing.ts, lib/text/headlines.ts) and oriz-apps-oriz-images.
import type { Message } from './prompts';

const ONLY_RESULT = 'Reply with the result only. No preface, no notes.';

// ---------- writing assistant ----------

export const GENRES = [
  {
    id: 'blog',
    label: 'Article or blog',
    system:
      'You are a clear, direct blog writer. Write an engaging, scannable post with a strong opening, clear headings and a practical takeaway.',
  },
  {
    id: 'email',
    label: 'Email or letter',
    system:
      'You are an experienced business writer. Write a concise, polite email with a clear subject line and call to action.',
  },
  {
    id: 'essay',
    label: 'Essay',
    system: 'You are a thoughtful essayist. Build a clear thesis, support it with concrete examples, and close cleanly.',
  },
  {
    id: 'story',
    label: 'Short story',
    system: 'You are a fiction writer. Write vivid prose with concrete sensory detail, clear scene and natural dialogue.',
  },
  { id: 'poem', label: 'Poem', system: 'You are a poet. Write fresh, image-driven verse with attention to rhythm and line breaks.' },
  {
    id: 'lyrics',
    label: 'Song lyrics',
    system: 'You are a songwriter. Write singable lyrics with clear verse, chorus and bridge sections and a memorable hook.',
  },
] as const;
export type Genre = (typeof GENRES)[number]['id'];

export const WRITING_STYLES = [
  { id: 'plain', label: 'Plain and clear' },
  { id: 'conversational', label: 'Conversational' },
  { id: 'formal', label: 'Formal' },
  { id: 'minimalist', label: 'Minimalist' },
  { id: 'academic', label: 'Academic' },
  { id: 'poetic', label: 'Poetic' },
] as const;
export type WritingStyle = (typeof WRITING_STYLES)[number]['id'];

export const TONES = ['neutral', 'friendly', 'persuasive', 'hopeful', 'urgent', 'empathetic', 'humorous', 'reflective'] as const;
export type Tone = (typeof TONES)[number];

export const DRAFT_LENGTHS = [
  { id: 'short', label: 'Short (about 120 words)', words: 'about 120 words' },
  { id: 'medium', label: 'Medium (about 280 words)', words: 'about 280 words' },
  { id: 'long', label: 'Long (about 550 words)', words: 'about 550 words' },
] as const;
export type DraftLength = (typeof DRAFT_LENGTHS)[number]['id'];

export interface DraftParams {
  genre: Genre;
  style?: WritingStyle;
  tone?: Tone;
  length?: DraftLength;
}

export function draftMessages(topic: string, p: DraftParams): Message[] {
  const g = GENRES.find(x => x.id === p.genre);
  if (!g) throw new Error(`Unknown writing type: ${p.genre}`);
  const len = DRAFT_LENGTHS.find(l => l.id === (p.length ?? 'medium'));
  if (!len) throw new Error(`Unknown length: ${p.length}`);
  const parts: string[] = [g.system];
  if (p.style) {
    const s = WRITING_STYLES.find(x => x.id === p.style);
    if (!s) throw new Error(`Unknown style: ${p.style}`);
    parts.push(`Style: ${s.label.toLowerCase()}.`);
  }
  if (p.tone) parts.push(`Tone: ${p.tone}.`);
  parts.push(`Target length: ${len.words}. Write in the language of the brief. Output only the finished draft. ${ONLY_RESULT}`);
  return [
    { role: 'system', content: parts.join(' ') },
    { role: 'user', content: topic },
  ];
}

/** Longest tail of the text sent for "continue writing". */
export const CONTINUE_TAIL = 4000;

export function continueMessages(text: string, direction = ''): Message[] {
  const d = direction.trim();
  return [
    {
      role: 'system',
      content: `Continue the text seamlessly from where it stops. Match its voice, tense and style. Do not repeat what is already written.${d ? ` Direction: ${d}.` : ''} ${ONLY_RESULT}`,
    },
    { role: 'user', content: text.slice(-CONTINUE_TAIL) },
  ];
}

// ---------- headline ideas ----------

const TEMPLATES: readonly ((topic: string, year: number) => string)[] = [
  t => `How to ${t}: A Step-by-Step Guide`,
  t => `${t}: The Complete Beginner's Guide`,
  (t, y) => `${t} in ${y}: What You Need to Know`,
  t => `7 Simple Ways to ${t}`,
  t => `10 Mistakes to Avoid When You ${t}`,
  t => `The Easiest Way to ${t} (Even If You Are Busy)`,
  t => `Why Most People Fail to ${t}, and How You Can Succeed`,
  t => `${t}: Myths vs Facts`,
  t => `What I Learned When I Tried to ${t}`,
  t => `A Quick Checklist to ${t}`,
  t => `${t} Explained in 5 Minutes`,
  t => `Do You Really Need to ${t}? An Honest Look`,
  t => `The Only ${t} Guide You Will Need`,
  t => `${t}: Questions People Ask Most`,
  t => `Before You ${t}, Read This`,
];
const TITLED = new Set([1, 2, 7, 10, 13]);

/** Search engines show about 60 characters of a title. */
export const SEO_TITLE_MAX = 60;

export interface HeadlineIdea {
  text: string;
  length: number;
  fitsSeoTitle: boolean;
}

function idea(text: string): HeadlineIdea {
  const length = [...text].length;
  return { text, length, fitsSeoTitle: length <= SEO_TITLE_MAX };
}

/** Offline template headlines. No network. */
export function headlineIdeas(topic: string, year = new Date().getFullYear()): HeadlineIdea[] {
  const raw = topic.trim().replace(/\s+/g, ' ').replace(/[.!?]+$/, '');
  if (!raw) return [];
  const verb = raw.replace(/^how to\s+/i, '');
  const titled = verb
    .split(' ')
    .map(w => (w ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .join(' ');
  return TEMPLATES.map((fn, i) => idea(fn(TITLED.has(i) ? titled : verb, year)));
}

export function headlineMessages(topic: string): Message[] {
  return [
    {
      role: 'system',
      content: `Write 10 honest, specific headline ideas for an article on the user's topic. Under ${SEO_TITLE_MAX} characters each. One per line, no numbering, no quotes, no clickbait. Keep the language of the topic. ${ONLY_RESULT}`,
    },
    { role: 'user', content: topic },
  ];
}

/** Splits an AI reply into clean headline lines: no numbers, bullets, quotes or duplicates. */
export function parseHeadlines(reply: string): HeadlineIdea[] {
  const seen = new Set<string>();
  const out: HeadlineIdea[] = [];
  for (const line of reply.split(/\r?\n/)) {
    const t = line
      .trim()
      .replace(/^(\d+[.)]|[-*•])\s*/, '')
      .replace(/^["'“”]+|["'“”]+$/g, '')
      .trim();
    const key = t.toLowerCase();
    if (!t || seen.has(key)) continue;
    seen.add(key);
    out.push(idea(t));
  }
  return out;
}

// ---------- image prompt help ----------

export function improveImagePromptMessages(prompt: string): Message[] {
  return [
    {
      role: 'system',
      content: `Rewrite this image idea as one vivid, safe image-generation prompt under 60 words. Add style, lighting and composition. ${ONLY_RESULT} No quotation marks.`,
    },
    { role: 'user', content: prompt },
  ];
}

/** A seed the user typed: a whole number from 0 up. Bad input becomes 0. */
export function cleanSeed(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0;
}
