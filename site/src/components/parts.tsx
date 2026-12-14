import { AI_THIRD_PARTY_NOTICE } from '@chirag127/oz-ai';
import { Alert, AlertDescription } from '@chirag127/oriz-shell/ui/alert';
import { Button } from '@chirag127/oriz-shell/ui/button';
import { Input } from '@chirag127/oriz-shell/ui/input';
import { Label } from '@chirag127/oriz-shell/ui/label';
import { CheckIcon, CopyIcon } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { KEY_PROVIDERS } from '~/lib/keys';
import type { UseAi } from './useAi';

export function CopyButton({ text, disabled }: { text: string; disabled?: boolean }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      setTimeout(() => setDone(false), 1500);
    } catch {
      // Clipboard can be blocked. The text stays selectable in the box.
    }
  };
  return (
    <Button type="button" variant="outline" onClick={copy} disabled={disabled || !text}>
      {done ? <CheckIcon aria-hidden="true" /> : <CopyIcon aria-hidden="true" />}
      {done ? 'Copied' : 'Copy'}
    </Button>
  );
}

export function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** Key box, errors, who answered, and the third-party notice. Put it under every AI tool. */
export function AiFooter({ ai }: { ai: UseAi }) {
  return (
    <div className="mt-4 grid gap-3">
      {ai.error && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{ai.error}</AlertDescription>
        </Alert>
      )}
      {ai.source && (
        <p className="text-xs text-muted-foreground" data-testid="source">
          Answered by: {ai.source}
        </p>
      )}
      <details className="rounded-lg border p-3 text-sm">
        <summary className="cursor-pointer font-medium">Use your own key (optional)</summary>
        <p className="mt-2 text-muted-foreground">
          A key gives you faster and steadier answers. It stays in this tab and is cleared when you close it. It is sent
          only to the provider it belongs to.
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {KEY_PROVIDERS.map(p => (
            <Field key={p.id} id={`key-${p.id}`} label={p.label}>
              <Input
                id={`key-${p.id}`}
                type="password"
                autoComplete="off"
                spellCheck={false}
                value={ai.keys[p.id] ?? ''}
                onChange={e => ai.changeKey(p.id, e.target.value)}
              />
            </Field>
          ))}
        </div>
      </details>
      <p role="note" className="text-xs text-muted-foreground">
        {AI_THIRD_PARTY_NOTICE}
      </p>
    </div>
  );
}
