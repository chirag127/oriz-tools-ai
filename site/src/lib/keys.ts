// A visitor can add their own key. It lives in this tab only (session storage), never in a file or a server.

export const KEY_STORAGE = 'oriz-ai:keys';

export const KEY_PROVIDERS = [
  { id: 'gemini', label: 'Google Gemini' },
  { id: 'openrouter', label: 'OpenRouter' },
  { id: 'groq', label: 'Groq' },
  { id: 'cohere', label: 'Cohere' },
  { id: 'anthropic', label: 'Anthropic' },
] as const;

export type KeyProviderId = (typeof KEY_PROVIDERS)[number]['id'];
export type Keys = Partial<Record<KeyProviderId, string>>;
export type KeyStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const IDS: readonly string[] = KEY_PROVIDERS.map(p => p.id);

/** Reads stored JSON. Unknown providers, non-strings and blank keys are dropped. */
export function parseKeys(raw: string | null | undefined): Keys {
  if (!raw) return {};
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return {};
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return {};
  const keys: Keys = {};
  for (const [id, value] of Object.entries(data)) {
    if (IDS.includes(id) && typeof value === 'string' && value.trim()) keys[id as KeyProviderId] = value.trim();
  }
  return keys;
}

export function serializeKeys(keys: Keys): string {
  return JSON.stringify(parseKeys(JSON.stringify(keys)));
}

function sessionStore(): KeyStore | undefined {
  try {
    return globalThis.sessionStorage;
  } catch {
    return undefined;
  }
}

export function loadKeys(store: KeyStore | undefined = sessionStore()): Keys {
  try {
    return parseKeys(store?.getItem(KEY_STORAGE));
  } catch {
    return {};
  }
}

/** Saves one key, or removes it when `key` is blank. Returns the keys now stored. */
export function setKey(id: KeyProviderId, key: string, store: KeyStore | undefined = sessionStore()): Keys {
  const keys = loadKeys(store);
  const clean = key.trim();
  if (clean) keys[id] = clean;
  else delete keys[id];
  try {
    if (Object.keys(keys).length > 0) store?.setItem(KEY_STORAGE, serializeKeys(keys));
    else store?.removeItem(KEY_STORAGE);
  } catch {
    // Storage can be blocked. The key then lasts for this page only, which is the safe outcome.
  }
  return keys;
}
