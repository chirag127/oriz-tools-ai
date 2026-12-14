import { chromeDetectLanguage, chromeSummarize, chromeTranslate } from '@chirag127/oz-ai';
import { Button } from '@chirag127/oriz-shell/ui/button';
import { NativeSelect, NativeSelectOption } from '@chirag127/oriz-shell/ui/native-select';
import { Textarea } from '@chirag127/oriz-shell/ui/textarea';
import { ArrowLeftRightIcon, SquareIcon } from 'lucide-react';
import { useState } from 'react';
import {
  checkText,
  chromeSummaryOptions,
  cleanReply,
  countChanges,
  type Dialect,
  grammarMessages,
  LANGUAGES,
  REWRITE_MODES,
  type RewriteMode,
  rewriteMessages,
  type SummaryFormat,
  type SummaryLength,
  summarizeMessages,
  translateMessages,
  wordDiff,
} from '~/lib/prompts';
import { textStats } from '~/lib/run';
import { CopyButton, Field, AiFooter } from './parts';
import { useAi } from './useAi';

function Counter({ text }: { text: string }) {
  const s = textStats(text);
  return (
    <span>
      {s.words} words, {s.chars} characters
    </span>
  );
}

function InputBox({ value, onChange, id }: { value: string; onChange(v: string): void; id: string }) {
  return (
    <Field id={id} label="Your text" hint={<Counter text={value} />}>
      <Textarea
        id={id}
        rows={9}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder="Paste or type text here"
      />
    </Field>
  );
}

function OutputBox({ id, value, label = 'Result' }: { id: string; value: string; label?: string }) {
  return (
    <Field id={id} label={label} hint={value ? <Counter text={value} /> : undefined}>
      <Textarea id={id} rows={9} readOnly value={value} placeholder="The result appears here" />
    </Field>
  );
}

function RunButtons({ busy, onRun, label, onStop }: { busy: boolean; onRun(): void; label: string; onStop(): void }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button type="button" onClick={onRun} disabled={busy}>
        {busy ? 'Working…' : label}
      </Button>
      {busy && (
        <Button type="button" variant="outline" onClick={onStop}>
          <SquareIcon aria-hidden="true" /> Stop
        </Button>
      )}
    </div>
  );
}

export function RewriteTool() {
  const ai = useAi();
  const [text, setText] = useState('');
  const [mode, setMode] = useState<RewriteMode>('standard');
  const [out, setOut] = useState('');

  const go = async () => {
    const c = checkText(text);
    if (!c.ok) return ai.setError(c.reason);
    setOut('');
    const reply = await ai.run(rewriteMessages(c.text, mode), setOut);
    if (reply !== undefined) setOut(cleanReply(reply));
  };

  return (
    <div className="grid gap-4">
      <div className="grid gap-6 lg:grid-cols-2">
        <InputBox id="rw-in" value={text} onChange={setText} />
        <OutputBox id="rw-out" value={out} />
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <Field id="rw-mode" label="Style">
          <NativeSelect id="rw-mode" value={mode} onChange={e => setMode(e.target.value as RewriteMode)}>
            {REWRITE_MODES.map(m => (
              <NativeSelectOption key={m.id} value={m.id}>
                {m.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <RunButtons busy={ai.busy} onRun={go} onStop={ai.stop} label="Rewrite" />
        <CopyButton text={out} />
      </div>
      <AiFooter ai={ai} />
    </div>
  );
}

export function SummarizeTool() {
  const ai = useAi();
  const [text, setText] = useState('');
  const [length, setLength] = useState<SummaryLength>('medium');
  const [format, setFormat] = useState<SummaryFormat>('paragraph');
  const [out, setOut] = useState('');
  const [working, setWorking] = useState(false);

  const go = async () => {
    const c = checkText(text);
    if (!c.ok) return ai.setError(c.reason);
    setOut('');
    ai.setError(undefined);
    ai.setSource(undefined);
    setWorking(true);
    try {
      const local = await chromeSummarize(c.text, chromeSummaryOptions(length, format)).catch(() => undefined);
      if (local) {
        setOut(local.trim());
        ai.setSource('Chrome built-in AI (on your device)');
        return;
      }
    } finally {
      setWorking(false);
    }
    const reply = await ai.run(summarizeMessages(c.text, length, format), setOut);
    if (reply !== undefined) setOut(cleanReply(reply));
  };

  return (
    <div className="grid gap-4">
      <div className="grid gap-6 lg:grid-cols-2">
        <InputBox id="sm-in" value={text} onChange={setText} />
        <OutputBox id="sm-out" value={out} label="Summary" />
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <Field id="sm-len" label="Length">
          <NativeSelect id="sm-len" value={length} onChange={e => setLength(e.target.value as SummaryLength)}>
            <NativeSelectOption value="short">Short</NativeSelectOption>
            <NativeSelectOption value="medium">Medium</NativeSelectOption>
            <NativeSelectOption value="long">Long</NativeSelectOption>
          </NativeSelect>
        </Field>
        <Field id="sm-fmt" label="Format">
          <NativeSelect id="sm-fmt" value={format} onChange={e => setFormat(e.target.value as SummaryFormat)}>
            <NativeSelectOption value="paragraph">Paragraph</NativeSelectOption>
            <NativeSelectOption value="bullets">Bullet points</NativeSelectOption>
          </NativeSelect>
        </Field>
        <RunButtons busy={ai.busy || working} onRun={go} onStop={ai.stop} label="Summarize" />
        <CopyButton text={out} />
      </div>
      <AiFooter ai={ai} />
    </div>
  );
}

export function GrammarTool() {
  const ai = useAi();
  const [text, setText] = useState('');
  const [dialect, setDialect] = useState<Dialect>('US');
  const [out, setOut] = useState('');
  const [original, setOriginal] = useState('');
  const [view, setView] = useState<'clean' | 'changes'>('clean');

  const go = async () => {
    const c = checkText(text);
    if (!c.ok) return ai.setError(c.reason);
    setOut('');
    setOriginal(c.text);
    const reply = await ai.run(grammarMessages(c.text, dialect), setOut);
    if (reply !== undefined) setOut(cleanReply(reply));
  };

  const parts = out && !ai.busy ? wordDiff(original, out) : [];
  const counts = countChanges(parts);

  return (
    <div className="grid gap-4">
      <div className="grid gap-6 lg:grid-cols-2">
        <InputBox id="gr-in" value={text} onChange={setText} />
        {view === 'changes' && parts.length > 0 ? (
          <div className="grid gap-1.5">
            <p className="text-sm font-medium">Changes</p>
            <div
              className="min-h-52 whitespace-pre-wrap rounded-md border p-3 text-sm"
              data-testid="diff"
              aria-live="polite"
            >
              {parts.map((p, i) =>
                p.kind === 'same' ? (
                  <span key={`${i}-s`}>{p.text}</span>
                ) : p.kind === 'del' ? (
                  <del key={`${i}-d`} className="bg-destructive/10 text-destructive">
                    {p.text}
                  </del>
                ) : (
                  <ins key={`${i}-a`} className="bg-primary/10 underline">
                    {p.text}
                  </ins>
                ),
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {counts.removed} words removed, {counts.added} words added
            </p>
          </div>
        ) : (
          <OutputBox id="gr-out" value={out} label="Corrected text" />
        )}
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <Field id="gr-dia" label="Spelling">
          <NativeSelect id="gr-dia" value={dialect} onChange={e => setDialect(e.target.value as Dialect)}>
            <NativeSelectOption value="US">US English</NativeSelectOption>
            <NativeSelectOption value="UK">UK English</NativeSelectOption>
            <NativeSelectOption value="Indian">Indian English</NativeSelectOption>
          </NativeSelect>
        </Field>
        <RunButtons busy={ai.busy} onRun={go} onStop={ai.stop} label="Fix grammar" />
        <Button
          type="button"
          variant="outline"
          disabled={parts.length === 0}
          aria-pressed={view === 'changes'}
          onClick={() => setView(view === 'changes' ? 'clean' : 'changes')}
        >
          {view === 'changes' ? 'Show clean text' : 'Show changes'}
        </Button>
        <CopyButton text={out} />
      </div>
      <AiFooter ai={ai} />
    </div>
  );
}

export function TranslateTool() {
  const ai = useAi();
  const [text, setText] = useState('');
  const [source, setSource] = useState('auto');
  const [target, setTarget] = useState('hi');
  const [out, setOut] = useState('');
  const [working, setWorking] = useState(false);

  const go = async () => {
    const c = checkText(text);
    if (!c.ok) return ai.setError(c.reason);
    setOut('');
    ai.setError(undefined);
    ai.setSource(undefined);
    setWorking(true);
    try {
      const from = source === 'auto' ? await chromeDetectLanguage(c.text).catch(() => undefined) : source;
      if (from && from !== target) {
        const local = await chromeTranslate(c.text, from, target).catch(() => undefined);
        if (local) {
          setOut(local.trim());
          ai.setSource('Chrome built-in AI (on your device)');
          return;
        }
      }
    } finally {
      setWorking(false);
    }
    const reply = await ai.run(translateMessages(c.text, target, source), setOut);
    if (reply !== undefined) setOut(cleanReply(reply));
  };

  const swap = () => {
    if (source === 'auto') return;
    setSource(target);
    setTarget(source);
    setText(out);
    setOut('');
  };

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <Field id="tr-src" label="From">
          <NativeSelect id="tr-src" value={source} onChange={e => setSource(e.target.value)}>
            <NativeSelectOption value="auto">Detect language</NativeSelectOption>
            {LANGUAGES.map(l => (
              <NativeSelectOption key={l.code} value={l.code}>
                {l.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={swap}
          disabled={source === 'auto'}
          aria-label="Swap languages"
        >
          <ArrowLeftRightIcon aria-hidden="true" />
        </Button>
        <Field id="tr-tgt" label="To">
          <NativeSelect id="tr-tgt" value={target} onChange={e => setTarget(e.target.value)}>
            {LANGUAGES.map(l => (
              <NativeSelectOption key={l.code} value={l.code}>
                {l.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <InputBox id="tr-in" value={text} onChange={setText} />
        <OutputBox id="tr-out" value={out} label="Translation" />
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <RunButtons busy={ai.busy || working} onRun={go} onStop={ai.stop} label="Translate" />
        <CopyButton text={out} />
      </div>
      <AiFooter ai={ai} />
    </div>
  );
}
