import { describe, expect, it } from 'vitest';
import { imageUrl } from '../src/lib/prompts';
import { toolBySlug } from '../src/lib/tools';
import {
  CONTINUE_TAIL,
  cleanSeed,
  continueMessages,
  draftMessages,
  headlineIdeas,
  headlineMessages,
  improveImagePromptMessages,
  parseHeadlines,
} from '../src/lib/writing';

describe('draftMessages', () => {
  it('builds a system prompt from type, style, tone and length', () => {
    const m = draftMessages('Morning walks', { genre: 'email', style: 'formal', tone: 'hopeful', length: 'short' });
    expect(m[0]?.content).toContain('business writer');
    expect(m[0]?.content).toContain('Style: formal.');
    expect(m[0]?.content).toContain('Tone: hopeful.');
    expect(m[0]?.content).toContain('about 120 words');
    expect(m[1]).toEqual({ role: 'user', content: 'Morning walks' });
  });
  it('defaults to medium length', () => {
    expect(draftMessages('x', { genre: 'poem' })[0]?.content).toContain('about 280 words');
  });
  it('rejects an unknown type', () => {
    expect(() => draftMessages('x', { genre: 'nope' as never })).toThrow(/Unknown/);
  });
});

describe('continueMessages', () => {
  it('sends only the tail and adds the direction', () => {
    const text = `${'a'.repeat(CONTINUE_TAIL)}END`;
    const m = continueMessages(text, '  add a tip ');
    expect((m[1]?.content as string).length).toBe(CONTINUE_TAIL);
    expect(m[1]?.content as string).toMatch(/END$/);
    expect(m[0]?.content).toContain('Direction: add a tip.');
  });
  it('omits an empty direction', () => {
    expect(continueMessages('hi')[0]?.content).not.toContain('Direction');
  });
});

describe('headlineIdeas', () => {
  it('returns nothing for an empty topic', () => {
    expect(headlineIdeas('  ')).toEqual([]);
  });
  it('fills 15 templates, strips "how to" and title-cases where needed', () => {
    const ideas = headlineIdeas('How to save tax.', 2026);
    expect(ideas).toHaveLength(15);
    expect(ideas[0]?.text).toBe('How to save tax: A Step-by-Step Guide');
    expect(ideas[2]?.text).toBe('Save Tax in 2026: What You Need to Know');
  });
  it('marks long titles', () => {
    const long = headlineIdeas('x'.repeat(70))[0];
    expect(long?.fitsSeoTitle).toBe(false);
    expect(headlineIdeas('save tax')[3]?.fitsSeoTitle).toBe(true);
  });
});

describe('headline AI helpers', () => {
  it('asks for 10 ideas under 60 characters', () => {
    expect(headlineMessages('tax')[0]?.content).toContain('10');
    expect(headlineMessages('tax')[0]?.content).toContain('60');
  });
  it('parses numbered, bulleted and quoted lines and drops duplicates', () => {
    const out = parseHeadlines('1. "First idea"\n- Second idea\n\n2) first idea\n• Third');
    expect(out.map(i => i.text)).toEqual(['First idea', 'Second idea', 'Third']);
  });
});

describe('image generate additions', () => {
  it('cleans the seed', () => {
    expect(cleanSeed(12.7)).toBe(12);
    expect(cleanSeed(-3)).toBe(0);
    expect(cleanSeed(Number.NaN)).toBe(0);
  });
  it('turns the safety filter on and keeps the seed', () => {
    const u = new URL(imageUrl('a fox', { seed: 42 }));
    expect(u.searchParams.get('safe')).toBe('true');
    expect(u.searchParams.get('seed')).toBe('42');
  });
  it('builds a prompt-improve request', () => {
    expect(improveImagePromptMessages('fox')[0]?.content).toContain('under 60 words');
  });
});

describe('registry', () => {
  it('has the new tools', () => {
    expect(toolBySlug('writing-assistant').name).toBe('AI Writing Assistant');
    expect(toolBySlug('headline-ideas').faqs.length).toBeGreaterThan(2);
  });
});
