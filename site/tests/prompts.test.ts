import { describe, expect, it } from 'vitest';
import {
  ALT_TEXT_MAX,
  altTextMessages,
  checkText,
  chromeSummaryOptions,
  cleanAltText,
  cleanReply,
  countChanges,
  fitWithin,
  grammarMessages,
  IMAGE_ENDPOINT,
  imageUrl,
  languageName,
  rewriteMessages,
  summarizeMessages,
  translateMessages,
  wordDiff,
} from '../src/lib/prompts';

describe('checkText', () => {
  it('rejects empty text', () => {
    expect(checkText('   ').ok).toBe(false);
  });
  it('rejects text over the limit', () => {
    const r = checkText('a'.repeat(21), 20);
    expect(r.ok).toBe(false);
    expect(r.reason).toContain('21');
  });
  it('trims and normalizes line endings', () => {
    expect(checkText('  hi\r\nthere ')).toEqual({ ok: true, text: 'hi\nthere' });
  });
});

describe('rewrite', () => {
  it('builds a system and a user message', () => {
    const m = rewriteMessages('Hello world', 'formal');
    expect(m).toHaveLength(2);
    expect(m[0]?.content).toContain('formal');
    expect(m[1]).toEqual({ role: 'user', content: 'Hello world' });
  });
  it('throws on an unknown mode', () => {
    // @ts-expect-error testing a bad mode
    expect(() => rewriteMessages('x', 'weird')).toThrow(/Unknown rewrite mode/);
  });
});

describe('summarize', () => {
  it('asks for bullets', () => {
    expect(summarizeMessages('text', 'short', 'bullets')[0]?.content).toContain('bullet');
  });
  it('maps choices to Chrome options', () => {
    expect(chromeSummaryOptions('long', 'bullets')).toEqual({ type: 'key-points', length: 'long' });
    expect(chromeSummaryOptions('short', 'paragraph')).toEqual({ type: 'tldr', length: 'short' });
  });
});

describe('grammar', () => {
  it('names the dialect', () => {
    expect(grammarMessages('x', 'UK')[0]?.content).toContain('UK English');
  });
  it('diffs words', () => {
    const parts = wordDiff('She go to school', 'She goes to school');
    expect(parts.map(p => p.kind)).toEqual(['same', 'del', 'add', 'same']);
    expect(countChanges(parts)).toEqual({ removed: 1, added: 1 });
  });
  it('reports no changes for equal text', () => {
    const parts = wordDiff('same text here', 'same text here');
    expect(parts).toHaveLength(1);
    expect(parts[0]?.kind).toBe('same');
    expect(countChanges(parts)).toEqual({ removed: 0, added: 0 });
  });
  it('handles an empty side', () => {
    expect(wordDiff('', 'new words')).toEqual([{ kind: 'add', text: 'new words' }]);
    expect(wordDiff('old words', '')).toEqual([{ kind: 'del', text: 'old words' }]);
  });
});

describe('translate', () => {
  it('uses language names', () => {
    expect(languageName('hi')).toBe('Hindi');
    const m = translateMessages('Hello', 'fr', 'en');
    expect(m[0]?.content).toContain('from English to French');
  });
  it('detects the source when auto', () => {
    expect(translateMessages('Hello', 'de')[0]?.content).toContain('detect it');
  });
  it('throws on an unknown code', () => {
    expect(() => translateMessages('x', 'xx')).toThrow(/Unknown language/);
  });
});

describe('alt text', () => {
  it('sends the image as an image_url part', () => {
    const m = altTextMessages('data:image/jpeg;base64,AAA', 'a recipe blog');
    const parts = m[1]?.content as { type: string }[];
    expect(parts.map(p => p.type)).toEqual(['text', 'image_url']);
    expect(m[0]?.content).toContain('a recipe blog');
  });
  it('cleans label, filler and quotes', () => {
    expect(cleanAltText('Alt text: "An image of a red bicycle leaning on a wall."')).toBe(
      'A red bicycle leaning on a wall.',
    );
  });
  it('joins lines', () => {
    expect(cleanAltText('A dog\nrunning')).toBe('A dog running');
  });
  it('shortens long text on a word edge', () => {
    const out = cleanAltText('word '.repeat(60));
    expect(out.length).toBeLessThanOrEqual(ALT_TEXT_MAX);
    expect(out.endsWith('…')).toBe(true);
  });
});

describe('cleanReply', () => {
  it('removes a code fence', () => {
    expect(cleanReply('```\nhello\n```')).toBe('hello');
  });
  it('removes wrapping quotes', () => {
    expect(cleanReply('"hello there"')).toBe('hello there');
  });
  it('keeps inner quotes', () => {
    expect(cleanReply('"a" and "b"')).toBe('"a" and "b"');
  });
});

describe('imageUrl', () => {
  it('builds a Pollinations URL', () => {
    const url = imageUrl('a red fox', { size: 'landscape', style: 'watercolor', seed: 7.9 });
    expect(url.startsWith(`${IMAGE_ENDPOINT}/`)).toBe(true);
    const u = new URL(url);
    expect(u.searchParams.get('width')).toBe('1344');
    expect(u.searchParams.get('height')).toBe('768');
    expect(u.searchParams.get('seed')).toBe('7');
    expect(decodeURIComponent(u.pathname)).toContain('a red fox, soft watercolor painting');
  });
  it('rejects an empty prompt', () => {
    expect(() => imageUrl('   ')).toThrow(/Describe/);
  });
  it('rejects a very long prompt', () => {
    expect(() => imageUrl('x'.repeat(1001))).toThrow(/1000/);
  });
});

describe('fitWithin', () => {
  it('scales down by the longer side', () => {
    expect(fitWithin(2000, 1000, 500)).toEqual({ width: 500, height: 250 });
  });
  it('never scales up', () => {
    expect(fitWithin(100, 50, 500)).toEqual({ width: 100, height: 50 });
  });
  it('throws on zero size', () => {
    expect(() => fitWithin(0, 10, 100)).toThrow();
  });
});
