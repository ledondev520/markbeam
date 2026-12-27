import { writeFile } from 'node:fs/promises';
import { withPage } from '../tests/lib.mjs';

/*
 * How Markbeam does on the published CommonMark and GFM examples, for /markdown-support (MB-054).
 *
 *   npm run dev                            in one terminal
 *   node scripts/spec-results.mjs          in another
 *
 * Every example goes through `renderMarkdown`, the function the preview uses, so the numbers
 * include Markbeam's own extensions and its sanitiser. The expected HTML is passed through the
 * same sanitiser first. Otherwise each raw HTML example would count as a parsing failure, when
 * the difference is that Markbeam removes unsafe tags on purpose. The number of examples the
 * sanitiser changes is reported, so that choice can be judged.
 *
 * Ignored in the comparison: heading ids and checkbox labels, which Markbeam adds, and white
 * space outside <pre>.
 */
const COMMONMARK = { version: '0.31.2', url: 'https://spec.commonmark.org/0.31.2/spec.json' };
const GFM = {
  version: '0.29-gfm',
  url: 'https://raw.githubusercontent.com/github/cmark-gfm/master/test/spec.txt'
};

const download = async (url) => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`${url} answered ${response.status}`);
  }
  return response.text();
};

/** The examples in a spec.txt file, with the heading each one sits under. */
const examplesIn = (text) => {
  const fence = '`'.repeat(32);
  const examples = [];
  let section = '';
  let open = null;
  for (const line of text.split('\n')) {
    if (open) {
      if (line === fence) {
        examples.push({
          example: examples.length + 1,
          section,
          extension: open.extension,
          markdown: open.markdown.map((l) => `${l}\n`).join('').replaceAll('→', '\t'),
          html: open.html.map((l) => `${l}\n`).join('').replaceAll('→', '\t')
        });
        open = null;
      } else if (line === '.' && !open.inHtml) {
        open.inHtml = true;
      } else {
        (open.inHtml ? open.html : open.markdown).push(line);
      }
    } else if (line.startsWith(`${fence} example`)) {
      open = { extension: line.slice(fence.length + 8).trim(), markdown: [], html: [] };
    } else if (/^#{1,6} /.test(line)) {
      section = line.replace(/^#+ /, '').trim();
    }
  }
  return examples;
};

const run = (page, examples, mode) =>
  page.evaluate(
    async (list, parser) => {
      const { renderMarkdown } = await import('/src/markdown/index.js');
      // Read from the module graph rather than by package name, which a browser cannot resolve.
      const source = await (await fetch('/src/markdown/index.js')).text();
      const purifier = source.match(/import DOMPurify from "([^"]+)"/)[1];
      const { default: DOMPurify } = await import(purifier);

      const normal = (html) => {
        const root = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html').body;
        root.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach((el) => el.removeAttribute('id'));
        root.querySelectorAll('input').forEach((el) => el.removeAttribute('aria-label'));
        const walk = (node, pre) => {
          if (node.nodeType === Node.TEXT_NODE) {
            return pre ? node.data : node.data.replace(/\s+/g, ' ');
          }
          if (node.nodeType !== Node.ELEMENT_NODE) {
            return '';
          }
          const names = [...node.attributes].map(({ name, value }) => `${name}=${value}`).sort();
          const inner = [...node.childNodes].map((n) => walk(n, pre || node.localName === 'pre')).join('');
          return `<${[node.localName, ...names].join(' ')}>${inner}</${node.localName}>`;
        };
        const blocks = 'p|h[1-6]|ul|ol|li|blockquote|pre|hr|table|thead|tbody|tr|th|td|div|body|br';
        return walk(root, false)
          .replace(new RegExp(`\\s*(</?(?:${blocks})(?: [^>]*)?>)`, 'g'), '$1')
          .replace(new RegExp(`(<(?!/?pre)/?(?:${blocks})(?: [^>]*)?>)\\s*`, 'g'), '$1');
      };

      return list.map(({ markdown, html }) => {
        const clean = DOMPurify.sanitize(html);
        let actual;
        try {
          actual = renderMarkdown(markdown, parser);
        } catch (error) {
          actual = `threw: ${error.message}`;
        }
        return {
          pass: normal(actual) === normal(clean),
          sanitised: normal(clean) !== normal(html),
          actual
        };
      });
    },
    examples,
    mode
  );

const summary = (examples, results) => {
  const sections = {};
  examples.forEach(({ section }, i) => {
    sections[section] ??= { passed: 0, total: 0 };
    sections[section].total += 1;
    sections[section].passed += results[i].pass ? 1 : 0;
  });
  return {
    passed: results.filter(({ pass }) => pass).length,
    total: examples.length,
    changedBySanitiser: results.filter(({ sanitised }) => sanitised).length,
    sections,
    failures: examples
      .map(({ example, section, markdown, html }, i) => ({ example, section, markdown, html, ...results[i] }))
      .filter(({ pass }) => !pass)
      .map(({ example, section, markdown, html, actual }) => ({ example, section, markdown, expected: html, actual }))
  };
};

const commonmark = JSON.parse(await download(COMMONMARK.url));
const gfm = examplesIn(await download(GFM.url));

const report = await withPage(async (page) => ({
  date: new Date().toISOString().slice(0, 10),
  browser: await page.browser().version(),
  commonmark: { ...COMMONMARK, ...summary(commonmark, await run(page, commonmark, 'commonmark')) },
  gfm: { ...GFM, ...summary(gfm, await run(page, gfm, 'gfm')) }
}));

await writeFile('docs/spec-results.json', `${JSON.stringify(report, null, 2)}\n`);
for (const name of ['commonmark', 'gfm']) {
  const { version, passed, total, changedBySanitiser } = report[name];
  console.log(`${name} ${version}: ${passed} of ${total}, ${changedBySanitiser} changed by the sanitiser`);
}
