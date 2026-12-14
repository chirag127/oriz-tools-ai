import { describe, expect, it } from 'vitest';
import { KEY_STORAGE, type KeyStore, loadKeys, parseKeys, serializeKeys, setKey } from '../src/lib/keys';
import { collect, describeError, textStats } from '../src/lib/run';

function memory(): KeyStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: k => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: k => void data.delete(k),
  };
}

describe('keys', () => {
  it('parses only known providers with text keys', () => {
    expect(parseKeys(JSON.stringify({ groq: ' abc ', evil: 'x', gemini: 5, cohere: '  ' }))).toEqual({ groq: 'abc' });
  });
  it('survives bad JSON and wrong shapes', () => {
    expect(parseKeys('{oops')).toEqual({});
    expect(parseKeys('[1,2]')).toEqual({});
    expect(parseKeys(null)).toEqual({});
  });
  it('round trips through the store', () => {
    const s = memory();
    setKey('groq', ' k1 ', s);
    setKey('gemini', 'k2', s);
    expect(loadKeys(s)).toEqual({ groq: 'k1', gemini: 'k2' });
    expect(serializeKeys({ groq: 'k1' })).toBe('{"groq":"k1"}');
  });
  it('removes a key when blank, and the entry when empty', () => {
    const s = memory();
    setKey('groq', 'k1', s);
    setKey('groq', '  ', s);
    expect(s.data.has(KEY_STORAGE)).toBe(false);
  });
  it('does not throw when storage fails', () => {
    const bad: KeyStore = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    };
    expect(loadKeys(bad)).toEqual({});
    expect(setKey('groq', 'k', bad)).toEqual({ groq: 'k' });
  });
});

describe('run helpers', () => {
  it('collects a stream and reports progress', async () => {
    async function* gen() {
      yield { content: 'Hel' };
      yield { content: 'lo' };
    }
    const seen: string[] = [];
    const text = await collect(gen(), t => seen.push(t));
    expect(text).toBe('Hello');
    expect(seen).toEqual(['Hel', 'Hello']);
  });
  it('shortens error messages', () => {
    expect(describeError(new Error('a\n  b'))).toBe('a b');
    expect(describeError('x'.repeat(400)).length).toBe(300);
    expect(describeError(new Error(''))).toBe('Something went wrong.');
  });
  it('counts words and characters', () => {
    expect(textStats('one two  three')).toEqual({ words: 3, chars: 14 });
    expect(textStats('')).toEqual({ words: 0, chars: 0 });
  });
});
