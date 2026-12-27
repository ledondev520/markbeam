import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

/*
 * Writes the opening of the welcome document into `index.html`, as the app renders it (MB-012).
 *
 *   npm run dev          # in one terminal
 *   npm run prerender    # in another, after changing the top of src/defaultDocument.js
 *
 * Two readers need it. Crawlers that do not run JavaScript saw an empty preview, and visitors
 * looked at two empty panes until Monaco had downloaded. It is committed rather than built,
 * because the renderer needs a browser and the build does not have one.
 *
 * Only the part above `STOP` is copied: enough to fill a screen and to say what Markbeam is,
 * without repeating the whole tour. `tests/seo.test.mjs` fails if the copy goes stale.
 */

const STOP = 'editing-not-just-writing';

const escapeHtml = (text) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The rendered opening, and the few source lines shown where the editor will appear. */
export const welcomeOpening = async (page) => {
  const { html, text } = await page.evaluate(async (stop) => {
    const [{ renderMarkdown }, { loadEmoji }, { DEFAULT_DOCUMENT }] = await Promise.all([
      import('/src/markdown/index.js'),
      import('/src/markdown/emoji.js'),
      import('/src/defaultDocument.js')
    ]);
    await loadEmoji();
    const box = document.createElement('div');
    box.innerHTML = renderMarkdown(DEFAULT_DOCUMENT);
    let node = box.querySelector(`#${stop}`);
    if (!node) {
      throw new Error(`The welcome document has no #${stop} heading to stop at`);
    }
    while (node) {
      const next = node.nextSibling;
      node.remove();
      node = next;
    }
    return { html: box.innerHTML.trim(), text: DEFAULT_DOCUMENT };
  }, STOP);

  return { preview: html, source: escapeHtml(text.slice(0, text.indexOf('\n## ')).trim()) };
};

const between = (html, name, content) => {
  const [open, close] = [`<!-- ${name}:start -->`, `<!-- ${name}:end -->`];
  const [start, end] = [html.indexOf(open), html.indexOf(close)];
  if (start < 0 || end < start) {
    throw new Error(`index.html has no ${name} markers`);
  }
  return html.slice(0, start + open.length) + content + html.slice(end);
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { withPage, ready } = await import('../tests/lib.mjs');
  await withPage(async (page) => {
    await ready(page);
    const { preview, source } = await welcomeOpening(page);
    const html = await readFile('index.html', 'utf8');
    const eol = html.includes('\r\n') ? '\r\n' : '\n';
    const next = between(between(html, 'welcome', preview), 'welcome-source', source);
    await writeFile('index.html', next.replace(/\r?\n/g, eol));
    console.log(`index.html: ${preview.length} characters of rendered text written`);
  });
}
