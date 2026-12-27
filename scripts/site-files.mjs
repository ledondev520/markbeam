import { readFile, readdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { pageToMarkdown } from './markdown.mjs';
import { DEFINITION, NOINDEX_FILES, nodesOf, ORIGIN, parsePage } from '../tests/siteRules.mjs';

/*
 * Writes the files in `public/` that only repeat what the pages already say (MB-008).
 *
 * Runs before every build (`prebuild` in package.json). The results are committed as well, so
 * the dev server and the tests see what production serves; the `pages` suite fails when a page
 * changed and `npm run site-files` was not run.
 *
 * Every date comes from `dateModified` in the page's own structured data. Never use the date of
 * the build: a sitemap whose dates move on every deploy teaches crawlers to ignore them.
 */

const escapeXml = (text) =>
  String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Guides are named after their subject; /about and the like are not guides. */
const GUIDE = /^(csv-|markdown-|mermaid-)/;

const dateIn = (page, key) => nodesOf(page).find((node) => node[key])?.[key];

const sitemap = (pages) => {
  const entries = pages.map((page) => {
    const modified = dateIn(page, 'dateModified');
    if (!modified) {
      throw new Error(`${page.file} has no dateModified in its structured data`);
    }
    return `  <url>\n    <loc>${escapeXml(page.canonical)}</loc>\n    <lastmod>${modified}</lastmod>\n  </url>\n`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<!-- Written by scripts/site-files.mjs from the pages themselves. Do not edit by hand. -->
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('')}</urlset>
`;
};

/** The guides, newest first. The hub is what makes a page one: it lists them. */
const guidesIn = (pages) => {
  const listed = pages.find(({ file }) => file === 'guides.html').links;
  return pages
    .filter(({ url }) => listed.includes(url.slice(ORIGIN.length)))
    .filter(({ file }) => GUIDE.test(file))
    .sort((a, b) => dateIn(b, 'datePublished').localeCompare(dateIn(a, 'datePublished')) || a.file.localeCompare(b.file));
};

const feed = (pages) => {
  const day = (date) => new Date(`${date}T00:00:00Z`).toUTCString();
  const guides = guidesIn(pages);
  const newest = guides.map((page) => dateIn(page, 'dateModified')).sort().at(-1);
  const items = guides.map(
    (page) => `    <item>
      <title>${escapeXml(page.headings[0].text)}</title>
      <link>${page.url}</link>
      <guid>${page.url}</guid>
      <pubDate>${day(dateIn(page, 'datePublished'))}</pubDate>
      <description>${escapeXml(page.meta('description'))}</description>
    </item>
`
  );
  return `<?xml version="1.0" encoding="UTF-8"?>
<!-- Written by scripts/site-files.mjs from the pages themselves. Do not edit by hand. -->
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Markbeam guides</title>
    <link>${ORIGIN}/guides</link>
    <atom:link href="${ORIGIN}/feed.xml" rel="self" type="application/rss+xml"/>
    <description>${escapeXml(pages.find(({ file }) => file === 'guides.html').meta('description'))}</description>
    <language>en</language>
    <lastBuildDate>${day(newest)}</lastBuildDate>
${items.join('')}  </channel>
</rss>
`;
};

/*
 * An optional map of the site for AI tools (MB-073). Google Search says it does not use this
 * file, so nothing on the site may depend on it.
 */
const llms = (pages) => {
  const entry = (page) => `- [${page.headings[0].text}](${page.url}): ${page.meta('description')}`;
  const named = (...files) => files.map((name) => entry(pages.find(({ file }) => file === name)));
  return `# Markbeam

> ${DEFINITION}

Markbeam is free, with no paid plan and no account. The source code is open under the AGPL-3.0 licence.

## Use it

- [Editor](${ORIGIN}/): ${pages.find(({ file }) => file === 'index.html').meta('description')}

## Guides

Each guide is also available as Markdown: add .md to its address. All of them are in [one file](${ORIGIN}/llms-full.txt).

${guidesIn(pages).map(entry).join('\n')}

## About

${named('about.html', 'privacy.html', 'contact.html').join('\n')}
- [Source code](https://github.com/sharjeelfaiq/markbeam): the public repository
`;
};

/** File name in `public/` to the text it should hold. Pure, so the tests can compare. */
export const siteFiles = (allPages) => {
  const pages = allPages.filter(({ file }) => !NOINDEX_FILES.has(file));
  // Copies for tools that read Markdown. vercel.json keeps them out of search results.
  const copies = [pages.find(({ file }) => file === 'about.html'), ...guidesIn(pages)].map((page) => [
    page.file.replace(/\.html$/, '.md'),
    pageToMarkdown(page)
  ]);
  return {
    ...Object.fromEntries(copies),
    'llms-full.txt': copies.map(([, text]) => text).join('\n---\n\n'),
    'sitemap.xml': sitemap(pages),
    'feed.xml': feed(pages),
    'llms.txt': llms(pages)
  };
};

export const readPages = async () => {
  const names = (await readdir('public')).filter((name) => name.endsWith('.html')).sort();
  const files = [['index.html', 'index.html'], ...names.map((name) => [name, `public/${name}`])];
  return Promise.all(files.map(async ([name, path]) => parsePage(name, await readFile(path, 'utf8'))));
};

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  for (const [name, text] of Object.entries(siteFiles(await readPages()))) {
    await writeFile(`public/${name}`, text);
    console.log(`public/${name}: ${text.length} characters`);
  }
}
