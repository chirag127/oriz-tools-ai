# oriz-tools-ai

ORIZ AI tools at `/tools/ai/`. Six tools that run in your browser:

| Tool | Path |
| --- | --- |
| AI rewrite and paraphrase | `/tools/ai/rewrite/` |
| AI summarize | `/tools/ai/summarize/` |
| AI grammar fix | `/tools/ai/grammar/` |
| AI image alt text | `/tools/ai/alt-text/` |
| AI image generate | `/tools/ai/image-generate/` |
| AI translate | `/tools/ai/translate/` |

Text goes to free third-party AI services through `@chirag127/oz-ai` (no server of ours).
Chrome built-in AI is used first for summarize and translate when it is available.
A visitor can add their own key in the page; it stays in the tab (session storage).

## Layout

- `site/` Astro project with React islands, Tailwind v4, kit shell (`@chirag127/oriz-shell`).
- `subs/` empty (leaf repo).

## Commands

Run from the repo root or from `site/`:

```
pnpm --dir site install
pnpm build   # astro build, output in site/out
pnpm test    # vitest
```

The umbrella build copies `site/out` into `dist/tools/ai/`.
