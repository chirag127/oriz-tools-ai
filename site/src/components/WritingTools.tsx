import { Button } from '@chirag127/oriz-shell/ui/button';
import { Input } from '@chirag127/oriz-shell/ui/input';
import { NativeSelect, NativeSelectOption } from '@chirag127/oriz-shell/ui/native-select';
import { Textarea } from '@chirag127/oriz-shell/ui/textarea';
import { useMemo, useState } from 'react';
import { checkText, cleanReply } from '~/lib/prompts';
import {
  continueMessages,
  DRAFT_LENGTHS,
  type DraftLength,
  draftMessages,
  GENRES,
  type Genre,
  type HeadlineIdea,
  headlineIdeas,
  headlineMessages,
  parseHeadlines,
  TONES,
  type Tone,
  WRITING_STYLES,
  type WritingStyle,
} from '~/lib/writing';
import { AiFooter, CopyButton, Field } from './parts';
import { useAi } from './useAi';

export function WritingAssistantTool() {
  const ai = useAi();
  const [genre, setGenre] = useState<Genre>('blog');
  const [style, setStyle] = useState<WritingStyle>('plain');
  const [tone, setTone] = useState<Tone>('friendly');
  const [length, setLength] = useState<DraftLength>('medium');
  const [topic, setTopic] = useState('');
  const [draft, setDraft] = useState('');
  const [direction, setDirection] = useState('');

  const write = async () => {
    const c = checkText(topic, 2000);
    if (!c.ok) return ai.setError(c.reason);
    setDraft('');
    const reply = await ai.run(draftMessages(c.text, { genre, style, tone, length }), setDraft);
    if (reply !== undefined) setDraft(cleanReply(reply));
  };

  const more = async () => {
    const c = checkText(draft, Number.POSITIVE_INFINITY);
    if (!c.ok) return ai.setError('Write or paste some text to continue first.');
    const start = draft.replace(/\s+$/, '');
    const reply = await ai.run(continueMessages(c.text, direction), t => setDraft(`${start}\n\n${t}`));
    if (reply !== undefined) setDraft(`${start}\n\n${cleanReply(reply)}`);
  };

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field id="wa-genre" label="Type">
          <NativeSelect id="wa-genre" value={genre} onChange={e => setGenre(e.target.value as Genre)}>
            {GENRES.map(g => (
              <NativeSelectOption key={g.id} value={g.id}>
                {g.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field id="wa-style" label="Style">
          <NativeSelect id="wa-style" value={style} onChange={e => setStyle(e.target.value as WritingStyle)}>
            {WRITING_STYLES.map(s => (
              <NativeSelectOption key={s.id} value={s.id}>
                {s.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field id="wa-tone" label="Tone">
          <NativeSelect id="wa-tone" value={tone} onChange={e => setTone(e.target.value as Tone)}>
            {TONES.map(t => (
              <NativeSelectOption key={t} value={t}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field id="wa-len" label="Length">
          <NativeSelect id="wa-len" value={length} onChange={e => setLength(e.target.value as DraftLength)}>
            {DRAFT_LENGTHS.map(l => (
              <NativeSelectOption key={l.id} value={l.id}>
                {l.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
      </div>
      <Field id="wa-topic" label="Topic or brief" hint={`${topic.length} of 2000 characters`}>
        <Textarea
          id="wa-topic"
          rows={3}
          maxLength={2000}
          value={topic}
          onChange={e => setTopic(e.target.value)}
          placeholder="Why a morning walk helps you focus at work"
        />
      </Field>
      <div className="flex flex-wrap items-end gap-3">
        <Button type="button" onClick={write} disabled={ai.busy}>
          {ai.busy ? 'Working…' : 'Write a draft'}
        </Button>
        {ai.busy && (
          <Button type="button" variant="outline" onClick={ai.stop}>
            Stop
          </Button>
        )}
      </div>
      <Field id="wa-draft" label="Draft (you can edit it)">
        <Textarea
          id="wa-draft"
          rows={12}
          value={draft}
          onChange={e => setDraft(e.target.value)}
          placeholder="The draft appears here. You can also paste your own text and continue it."
        />
      </Field>
      <div className="flex flex-wrap items-end gap-3">
        <Field id="wa-dir" label="Direction for the next part (optional)">
          <Input
            id="wa-dir"
            value={direction}
            maxLength={200}
            onChange={e => setDirection(e.target.value)}
            placeholder="Add a closing tip"
          />
        </Field>
        <Button type="button" variant="outline" onClick={more} disabled={ai.busy || !draft.trim()}>
          Continue writing
        </Button>
        <CopyButton text={draft} />
      </div>
      <AiFooter ai={ai} />
    </div>
  );
}

function IdeaList({ ideas, label }: { ideas: HeadlineIdea[]; label: string }) {
  if (ideas.length === 0) return null;
  return (
    <section className="grid gap-2" aria-label={label}>
      <h2 className="text-base font-semibold">{label}</h2>
      <ul className="divide-y rounded-lg border">
        {ideas.map(idea => (
          <li key={idea.text} className="flex flex-wrap items-center justify-between gap-2 p-3">
            <span>{idea.text}</span>
            <span className="flex items-center gap-2 text-xs text-muted-foreground">
              {idea.length} characters{idea.fitsSeoTitle ? '' : ', long for a search title'}
              <CopyButton text={idea.text} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function HeadlineIdeasTool() {
  const ai = useAi();
  const [topic, setTopic] = useState('');
  const [aiIdeas, setAiIdeas] = useState<HeadlineIdea[]>([]);
  const ideas = useMemo(() => headlineIdeas(topic), [topic]);

  const go = async () => {
    const c = checkText(topic, 300);
    if (!c.ok) return ai.setError(c.reason);
    setAiIdeas([]);
    const reply = await ai.run(headlineMessages(c.text));
    if (reply !== undefined) setAiIdeas(parseHeadlines(cleanReply(reply)));
  };

  return (
    <div className="grid gap-4">
      <Field id="hl-topic" label="Topic" hint="Template ideas update as you type. They are made on your device.">
        <Input
          id="hl-topic"
          value={topic}
          maxLength={300}
          onChange={e => setTopic(e.target.value)}
          placeholder="save tax on salary"
        />
      </Field>
      <div className="flex flex-wrap items-end gap-3">
        <Button type="button" onClick={go} disabled={ai.busy}>
          {ai.busy ? 'Working…' : 'More ideas with AI'}
        </Button>
        {ai.busy && (
          <Button type="button" variant="outline" onClick={ai.stop}>
            Stop
          </Button>
        )}
      </div>
      <IdeaList ideas={aiIdeas} label="AI headline ideas" />
      <IdeaList ideas={ideas} label="Template headline ideas" />
      <AiFooter ai={ai} />
    </div>
  );
}
