import { readFile, readdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { NOINDEX_FILES, nodesOf, parsePage } from '../tests/siteRules.mjs';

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

/** File name in `public/` to the text it should hold. Pure, so the tests can compare. */
export const siteFiles = (allPages) => {
  const pages = allPages.filter(({ file }) => !NOINDEX_FILES.has(file));
  return {
    'sitemap.xml': sitemap(pages)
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
