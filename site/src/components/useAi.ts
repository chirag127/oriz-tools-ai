import { type AiClient, type ChatMessage, createAiClient } from '@chirag127/oz-ai';
import { useCallback, useEffect, useRef, useState } from 'react';
import { type KeyProviderId, type Keys, loadKeys, setKey } from '~/lib/keys';
import { collect, describeError } from '~/lib/run';

export interface UseAi {
  keys: Keys;
  changeKey(id: KeyProviderId, value: string): void;
  busy: boolean;
  error: string | undefined;
  setError(message: string | undefined): void;
  /** Who answered the last request, for example `gemini` or `Chrome built-in AI`. */
  source: string | undefined;
  setSource(source: string | undefined): void;
  /** Runs a chat. Resolves to the full text, or undefined when it failed or was cancelled. */
  run(messages: ChatMessage[], onText?: (text: string) => void): Promise<string | undefined>;
  stop(): void;
}

/** One AI client per tool page. Keys come from this tab's session storage. */
export function useAi(): UseAi {
  const [keys, setKeys] = useState<Keys>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [source, setSource] = useState<string>();
  const client = useRef<AiClient | null>(null);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    setKeys(loadKeys());
  }, []);

  const changeKey = useCallback((id: KeyProviderId, value: string) => {
    setKeys(setKey(id, value));
  }, []);

  const stop = useCallback(() => abort.current?.abort(), []);

  const run = useCallback(
    async (messages: ChatMessage[], onText?: (text: string) => void) => {
      abort.current?.abort();
      const ctl = new AbortController();
      abort.current = ctl;
      setBusy(true);
      setError(undefined);
      setSource(undefined);
      try {
        client.current ??= createAiClient();
        client.current.configure({ keys });
        const stream = client.current.chat({ messages, signal: ctl.signal });
        const text = await collect(stream, onText);
        setSource(stream.provider);
        return text;
      } catch (err) {
        if (!ctl.signal.aborted) setError(describeError(err));
        return undefined;
      } finally {
        if (abort.current === ctl) setBusy(false);
      }
    },
    [keys],
  );

  return { keys, changeKey, busy, error, setError, source, setSource, run, stop };
}
