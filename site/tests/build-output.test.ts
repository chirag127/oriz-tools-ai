// Checks the built pages in out/ use the shared kit shell (owner decisions 2026-12-20).
// Run `pnpm build` first: this test reads the static output.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { TOOLS } from '../src/lib/tools';

const OUT = new URL('../out/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

function page(path: string): string {
  const file = join(OUT, path, 'index.html');
  if (!existsSync(file)) throw new Error(`Missing ${file}. Run pnpm build before pnpm test.`);
  return readFileSync(file, 'utf8');
}

function between(html: string, open: RegExp, close: string): string {
  const start = html.search(open);
  expect(start, `no match for ${open}`).toBeGreaterThanOrEqual(0);
  const end = html.indexOf(close, start);
  return html.slice(start, end + close.length);
}

const PAGES = ['', 'rewrite', 'image-generate'];

describe.each(PAGES)('built page /tools/ai/%s', (path) => {
  const html = page(path);
  const header = between(html, /<header data-oriz-header/, '</header>');
  const footer = between(html, /<footer/, '</footer>');

  it('has the kit header with ghost nav buttons and no pills', () => {
    expect(header).toContain('rounded-[0.5rem]');
    expect(header).not.toContain('rounded-full');
    expect(header).toContain('More tools');
    expect(html).not.toMatch(/\bsticky\b/);
  });

  it('has the kit sidebar with this site groups', () => {
    const sidebar = between(html, /<nav aria-label="Sidebar"/, '</nav>');
    for (const heading of ['Text', 'Writing', 'Images']) {
      expect(sidebar).toContain(`data-oriz-sidebar-heading class="px-3 pb-1 text-xs font-medium text-muted-foreground">${heading}<`);
    }
    for (const tool of TOOLS) expect(sidebar).toContain(`href="/tools/ai/${tool.slug}/"`);
  });

  it('has the kit footer with AGPL-3.0-or-later, Cookies and no MIT', () => {
    expect(footer).toContain('AGPL-3.0-or-later');
    expect(footer).toContain('href="/legal/cookies/">Cookies<');
    expect(html).not.toMatch(/\bMIT\b/);
    expect(html).not.toContain('Cookie policy');
  });

  it('uses the kit page frame', () => {
    expect(html).toContain('data-oriz-frame-content');
  });
});

describe('cards and current page', () => {
  it('home lists every tool as a kit link card with a description', () => {
    const html = page('');
    const cards = html.match(/class="group\/card [^"]*"/g) ?? [];
    expect(cards).toHaveLength(TOOLS.length);
    expect((html.match(/data-oriz-card-description/g) ?? []).length).toBe(TOOLS.length);
  });

  it('tool pages show related tools as kit link cards', () => {
    const html = page('rewrite');
    const cards = html.match(/class="group\/card [^"]*"/g) ?? [];
    expect(cards).toHaveLength(TOOLS.length - 1);
  });

  it('marks the current tool in the sidebar', () => {
    const sidebar = between(page('rewrite'), /<nav aria-label="Sidebar"/, '</nav>');
    expect(sidebar).toMatch(/href="\/tools\/ai\/rewrite\/" aria-current="page"/);
  });

  it('the CSS has the kit button and card classes (shell.css imported)', () => {
    const dir = join(OUT, '_astro');
    const css = readdirSync(dir)
      .filter((f) => f.endsWith('.css'))
      .map((f) => readFileSync(join(dir, f), 'utf8'))
      .join('\n');
    expect(css).toContain('.rounded-\\[0\\.5rem\\]');
    expect(css).toContain('group-hover\\/card');
  });
});
