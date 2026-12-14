// Stream helpers shared by every AI tool. No imports from the AI package, so they run in plain Node tests.

export interface Delta {
  content: string;
}

/** Reads a chat stream to the end. Calls `onText` with the growing text after each piece. */
export async function collect(stream: AsyncIterable<Delta>, onText?: (text: string) => void): Promise<string> {
  let text = '';
  for await (const delta of stream) {
    text += delta.content;
    onText?.(text);
  }
  return text;
}

/** A short message for the screen. Never longer than 300 characters. */
export function describeError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  const one = raw.replace(/\s+/g, ' ').trim() || 'Something went wrong.';
  return one.length > 300 ? `${one.slice(0, 299)}…` : one;
}

/** Counts words and characters for the small counters under the text boxes. */
export function textStats(text: string): { words: number; chars: number } {
  return { words: (text.match(/\S+/g) ?? []).length, chars: text.length };
}
