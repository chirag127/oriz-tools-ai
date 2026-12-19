import { Button } from '@chirag127/oriz-shell/ui/button';
import { Input } from '@chirag127/oriz-shell/ui/input';
import { NativeSelect, NativeSelectOption } from '@chirag127/oriz-shell/ui/native-select';
import { Textarea } from '@chirag127/oriz-shell/ui/textarea';
import { ShuffleIcon } from 'lucide-react';
import { useState } from 'react';
import { downloadImage, fileToDataUrl } from '~/lib/image';
import { cleanSeed, improveImagePromptMessages } from '~/lib/writing';
import {
  ALT_TEXT_MAX,
  altTextMessages,
  cleanAltText,
  cleanReply,
  IMAGE_SIZES,
  IMAGE_STYLES,
  type ImageSizeId,
  type ImageStyleId,
  imageUrl,
} from '~/lib/prompts';
import { describeError } from '~/lib/run';
import { AiFooter, CopyButton, Field } from './parts';
import { useAi } from './useAi';

export function AltTextTool() {
  const ai = useAi();
  const [preview, setPreview] = useState('');
  const [context, setContext] = useState('');
  const [alt, setAlt] = useState('');
  const [loading, setLoading] = useState(false);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    ai.setError(undefined);
    setAlt('');
    setLoading(true);
    try {
      setPreview(await fileToDataUrl(file));
    } catch (err) {
      setPreview('');
      ai.setError(describeError(err));
    } finally {
      setLoading(false);
    }
  };

  const go = async () => {
    if (!preview) return ai.setError('Choose an image first.');
    setAlt('');
    const reply = await ai.run(altTextMessages(preview, context));
    if (reply !== undefined) {
      setAlt(cleanAltText(reply));
      return;
    }
    // The free keyless services cannot read images. Say so and point to the fix instead of a bare failure.
    if (Object.keys(ai.keys).length === 0) {
      ai.setError(
        'No free service could read the image right now. Image reading works best with a free Gemini key: open "Use your own key (optional)" below, paste it, and press Write alt text again. Chrome built-in AI also works when your browser has it.',
      );
    }
  };

  return (
    <div className="grid gap-4">
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="grid gap-3">
          <Field id="alt-file" label="Image" hint="PNG, JPG, WebP or GIF. It is resized in your browser first.">
            <Input id="alt-file" type="file" accept="image/*" onChange={e => void pick(e.target.files?.[0])} />
          </Field>
          {loading && <p className="text-sm text-muted-foreground">Reading the image…</p>}
          {preview && (
            <img
              src={preview}
              alt="Your chosen file, shown for preview"
              className="max-h-72 w-auto rounded-md border"
            />
          )}
          <Field id="alt-ctx" label="Where is it used? (optional)">
            <Input
              id="alt-ctx"
              value={context}
              maxLength={200}
              onChange={e => setContext(e.target.value)}
              placeholder="For example: a recipe blog"
            />
          </Field>
        </div>
        <div className="grid gap-3">
          <Field id="alt-out" label="Alt text" hint={`${alt.length} of ${ALT_TEXT_MAX} characters`}>
            <Textarea
              id="alt-out"
              rows={5}
              value={alt}
              onChange={e => setAlt(e.target.value)}
              placeholder="The alt text appears here. You can edit it."
            />
          </Field>
        </div>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <Button type="button" onClick={go} disabled={ai.busy || !preview}>
          {ai.busy ? 'Working…' : 'Write alt text'}
        </Button>
        {ai.busy && (
          <Button type="button" variant="outline" onClick={ai.stop}>
            Stop
          </Button>
        )}
        <CopyButton text={alt} />
      </div>
      <AiFooter ai={ai} />
    </div>
  );
}

export function ImageGenerateTool() {
  const [prompt, setPrompt] = useState('');
  const [size, setSize] = useState<ImageSizeId>('square');
  const [style, setStyle] = useState<ImageStyleId>('none');
  const [url, setUrl] = useState('');
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [seed, setSeed] = useState(42);
  const ai = useAi();

  const improve = async () => {
    if (!prompt.trim()) return ai.setError('Describe the image first.');
    const reply = await ai.run(improveImagePromptMessages(prompt.trim()));
    if (reply !== undefined) setPrompt(cleanReply(reply).slice(0, 1000));
  };

  const generate = () => {
    try {
      setUrl(imageUrl(prompt, { size, style, seed: cleanSeed(seed) }));
      setState('loading');
      setMessage('');
    } catch (err) {
      setState('error');
      setMessage(describeError(err));
    }
  };

  const save = async () => {
    try {
      await downloadImage(url, `oriz-ai-image-${cleanSeed(seed)}.jpg`);
    } catch (err) {
      setMessage(`${describeError(err)} You can also right-click the image and save it.`);
    }
  };

  return (
    <div className="grid gap-4">
      <Field id="img-prompt" label="Describe the image" hint={`${prompt.length} of 1000 characters`}>
        <Textarea
          id="img-prompt"
          rows={3}
          maxLength={1000}
          value={prompt}
          onChange={e => setPrompt(e.target.value)}
          placeholder="A red fox in a snowy forest at sunrise"
        />
      </Field>
      <div className="flex flex-wrap items-end gap-3">
        <Button type="button" variant="outline" onClick={improve} disabled={ai.busy || !prompt.trim()}>
          {ai.busy ? 'Improving…' : 'Improve prompt with AI'}
        </Button>
        {ai.busy && (
          <Button type="button" variant="outline" onClick={ai.stop}>
            Stop
          </Button>
        )}
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <Field id="img-seed" label="Seed" hint="Same seed and prompt give the same image.">
          <Input
            id="img-seed"
            type="number"
            min={0}
            step={1}
            className="w-32"
            value={seed}
            onChange={e => setSeed(cleanSeed(Number(e.target.value)))}
          />
        </Field>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Random seed"
          onClick={() => setSeed(Math.floor(Math.random() * 1_000_000))}
        >
          <ShuffleIcon aria-hidden="true" />
        </Button>
        <Field id="img-size" label="Size">
          <NativeSelect id="img-size" value={size} onChange={e => setSize(e.target.value as ImageSizeId)}>
            {IMAGE_SIZES.map(s => (
              <NativeSelectOption key={s.id} value={s.id}>
                {s.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field id="img-style" label="Style">
          <NativeSelect id="img-style" value={style} onChange={e => setStyle(e.target.value as ImageStyleId)}>
            {IMAGE_STYLES.map(s => (
              <NativeSelectOption key={s.id} value={s.id}>
                {s.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Button type="button" onClick={generate} disabled={state === 'loading'}>
          {state === 'loading' ? 'Generating…' : 'Generate'}
        </Button>
        <Button type="button" variant="outline" onClick={save} disabled={state !== 'done'}>
          Download
        </Button>
      </div>
      {message && (
        <p role="alert" className="text-sm text-destructive">
          {message}
        </p>
      )}
      {url && (
        <img
          key={url}
          src={url}
          alt={`Generated image: ${prompt.trim().slice(0, 100)}`}
          className="max-h-[32rem] w-auto max-w-full rounded-md border"
          onLoad={() => setState('done')}
          onError={() => {
            setState('error');
            setMessage('The image service did not answer. Wait a few seconds and press New variation.');
          }}
        />
      )}
      <p role="note" className="text-xs text-muted-foreground">
        Your description is sent to Pollinations, a free third-party image service, which makes the image. Do not enter
        private or sensitive data. The service safety filter is on. AI-generated image: check it before you publish it.
      </p>
      <AiFooter ai={ai} />
    </div>
  );
}
