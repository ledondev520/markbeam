import { readFile, readdir } from 'node:fs/promises';
import { readPages, siteFiles } from '../scripts/site-files.mjs';
import { changedUrls, KEY } from '../scripts/indexnow.mjs';
import { checkSite, parsePage, RULES, DEFINITION_ELSEWHERE } from './siteRules.mjs';

/*
 * Every page of the site, checked against `tests/siteRules.mjs` (MB-090).
 *
 * Two halves. The first runs the rules over the real files. The second breaks a copy of the
 * site once per rule and requires that rule to object, so a rule that can no longer fail is
 * itself a failure. Adding a rule without a way to break it fails too.
 *
 * Reads source rather than the build: `public/` is copied verbatim by Vite, and the tags in
 * `index.html` pass through it unchanged.
 */

const loadSite = async () => {
  const files = await readdir('public', { recursive: true });
  const names = files.filter((name) => name.endsWith('.html') && !/[\\/]/.test(name)).sort();
  const sources = new Map([['index.html', await readFile('index.html', 'utf8')]]);
  for (const name of names) {
    sources.set(name, await readFile(`public/${name}`, 'utf8'));
  }
  // Width and height sit at a fixed place in a PNG header, so no image library is needed.
  const imageSizes = {};
  for (const name of files.filter((entry) => entry.endsWith('.png'))) {
    const bytes = await readFile(`public/${name}`);
    imageSizes[name.replaceAll('\\', '/')] = `${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`;
  }

  return {
    sources,
    imageSizes,
    files: new Set(files.map((name) => name.replaceAll('\\', '/'))),
    sitemap: siteFiles(await readPages())['sitemap.xml'],
    workflow: await readFile('.github/workflows/ci.yml', 'utf8'),
    vercel: JSON.parse(await readFile('vercel.json', 'utf8')),
    editorSource: await readFile('src/editor/index.js', 'utf8'),
    packageJson: JSON.parse(await readFile('package.json', 'utf8')),
    specResults: JSON.parse(await readFile('docs/spec-results.json', 'utf8')),
    elsewhere: Object.fromEntries(
      await Promise.all(
        DEFINITION_ELSEWHERE.map(async (name) => [name, await readFile(name, 'utf8')])
      )
    )
  };
};

const build = ({ sources, ...rest }) => ({
  ...rest,
  pages: [...sources].map(([file, source]) => parsePage(file, source))
});

/** A copy of the site with one page edited. Throws if the edit changed nothing. */
const edit = (site, file, from, to) => {
  const before = site.sources.get(file);
  const after = before.replace(from, to);
  if (after === before) {
    throw new Error(`the deliberate break for ${file} matched nothing`);
  }
  return { ...site, sources: new Map(site.sources).set(file, after) };
};

const PAGE = 'markdown-viewer.html';
const OTHER = 'markdown-to-pdf.html';

/* One deliberate break per rule, keyed by the rule's own name. */
const BREAKS = {
  'every page has its own title': (site) =>
    edit(site, PAGE, /<title>[^<]*<\/title>/, site.sources.get(OTHER).match(/<title>[^<]*<\/title>/)[0]),
  'every page has its own description': (site) =>
    edit(site, PAGE, /<meta name="description"[^>]*>/, ''),
  'every indexable page names itself as canonical': (site) =>
    edit(site, PAGE, /rel="canonical" href="[^"]*"/, 'rel="canonical" href="https://markbeam.app/"'),
  'only the listed pages are noindex': (site) =>
    edit(site, PAGE, '</title>', '</title><meta name="robots" content="noindex">'),
  'every page has one h1 and skips no heading level': (site) =>
    edit(site, PAGE, /<h2>([^<]*)<\/h2>/, '<h4>$1</h4>'),
  'every image has alt text, width and height': (site) =>
    edit(site, PAGE, '</main>', '<img src="/og.png"></main>'),
  'social tags match the page they are on': (site) =>
    edit(site, PAGE, /property="og:image" content="[^"]*"/, 'property="og:image" content="https://markbeam.app/gone.png"'),
  'no page text uses an em dash': (site) =>
    edit(site, PAGE, '</main>', '<p>One \u2014 two</p></main>'),
  'structured data parses': (site) =>
    edit(site, PAGE, '</head>', '<script type="application/ld+json">{"a":}</script></head>'),
  'the sitemap lists exactly the indexable pages': (site) => ({
    ...site,
    sitemap: site.sitemap.replace('/markdown-viewer<', '/markdown-reader<')
  }),
  'every internal link has something to point at': (site) =>
    edit(site, PAGE, 'href="/about"', 'href="/abuot"'),
  'each page answers at one URL only': (site) => ({
    ...site,
    vercel: { ...site.vercel, trailingSlash: undefined }
  }),
  'the definition is identical wherever it appears': (site) =>
    edit(site, 'about.html', 'that runs in the browser', 'that runs in a browser'),
  'FAQ markup says exactly what the page says': (site) =>
    edit(site, 'about.html', '"name": "Do you track me?"', '"name": "Do you track visitors?"'),
  'the homepage says who publishes the site': (site) =>
    edit(site, 'index.html', /"founder": \{[^}]*\}/, '"founder": {}'),
  'the preloaded editor is the one the app imports': (site) =>
    edit(site, 'index.html', /monaco-editor@[\d.]+/, 'monaco-editor@0.0.0'),
  'the hub and the guides link to each other': (site) =>
    edit(site, PAGE, /href="\/guides"/g, 'href="/about"'),
  'no internal link goes through a redirect': (site) =>
    edit(site, PAGE, 'href="/about"', 'href="/about.html"'),
  'titles and descriptions fit a search result': (site) =>
    edit(site, PAGE, /<title>/, '<title>A much longer opening than any search result has room for '),
  'every page links the site icons': (site) =>
    edit(site, PAGE, /<link rel="apple-touch-icon"[^>]*>/, ''),
  'structured data is one connected graph': (site) =>
    edit(site, PAGE, /"publisher": \{\s*"@id": "[^"]*"/, '"publisher": { "@id": "https://markbeam.app/#nobody"'),
  'the breadcrumb on the page matches its markup': (site) =>
    edit(site, PAGE, '<li><a href="/guides">Guides</a></li>', ''),
  'guides show an author and the dates in their markup': (site) =>
    edit(site, PAGE, '31 August 2026', '1 August 2026'),
  'social cards are complete on every page': (site) =>
    edit(site, PAGE, 'property="og:image:height" content="630"', 'property="og:image:height" content="600"'),
  'every page starts with a link to its content': (site) =>
    edit(site, PAGE, '<main id="content"', '<main'),
  'Markdown copies are kept out of search results': (site) => ({
    ...site,
    files: new Set([...site.files, 'new-guide.md'])
  }),
  'Markbeam is described with the same sentence outside the site too': (site) => ({
    ...site,
    elsewhere: { ...site.elsewhere, 'README.md': '# Markbeam' }
  }),
  'every page is within two clicks of the homepage, with two links to it': (site) => ({
    ...site,
    sources: new Map(site.sources).set('orphan.html', site.sources.get(PAGE))
  }),
  'published test results match the saved run': (site) => ({
    ...site,
    specResults: { ...site.specResults, gfm: { ...site.specResults.gfm, passed: 1 } }
  }),
  'schema text is plain, without HTML tags': (site) => edit(site, PAGE, '"headline": "', '"headline": "<b>'),
  'the deploy smoke test covers every indexable page': (site) => ({
    ...site,
    workflow: site.workflow.replaceAll('markdown-viewer', 'markdown-reader')
  })
};

export const suite = {
  name: 'pages',
  async run() {
    const site = await loadSite();
    const checks = checkSite(build(site)).map(({ name, problems }) => ({
      name,
      pass: problems.length === 0,
      detail: problems.length ? problems.join('; ') : `${site.sources.size} pages`
    }));

    const stale = [];
    for (const [name, text] of Object.entries(siteFiles(await readPages()))) {
      const saved = await readFile(`public/${name}`, 'utf8').catch(() => '');
      if (saved.replace(/\r\n/g, '\n') !== text) {
        stale.push(name);
      }
    }
    checks.push({
      name: 'generated files match the pages they repeat',
      pass: stale.length === 0,
      detail: stale.length ? `${stale.join(', ')}: run npm run site-files` : 'up to date'
    });

    const entry = (path, date) => `<url><loc>https://markbeam.app${path}</loc><lastmod>${date}</lastmod></url>`;
    const before = entry('/', '2026-01-01') + entry('/a', '2026-01-01') + entry('/gone', '2026-01-01');
    const after = entry('/', '2026-01-01') + entry('/a', '2026-01-02') + entry('/new', '2026-01-02');
    const sent = changedUrls(before, after).map((url) => url.replace('https://markbeam.app', ''));
    checks.push({
      name: 'IndexNow is told about changed, new and removed pages, and no others',
      pass: sent.join() === '/a,/new,/gone' && changedUrls(after, after).length === 0,
      detail: sent.join(', ')
    });
    const key = await readFile(`public/${KEY}.txt`, 'utf8').catch(() => null);
    checks.push({
      name: 'the IndexNow key file holds its own name',
      pass: key === KEY && /^[a-zA-Z0-9-]{8,128}$/.test(KEY),
      detail: key === null ? `public/${KEY}.txt is missing` : 'matches'
    });

    /*
     * Nobody lists pages by hand: a page that exists is in the sitemap. The file itself is not
     * in the repository, so there is no saved copy to forget.
     */
    const added = parsePage(
      'brand-new.html',
      site.sources.get(PAGE).replaceAll('/markdown-viewer"', '/brand-new"')
    );
    const listed = siteFiles([...(await readPages()), added])['sitemap.xml'];
    const ignored = (await readFile('.gitignore', 'utf8')).includes('public/sitemap.xml');
    checks.push({
      name: 'a new page appears in the sitemap without anyone adding it',
      pass: listed.includes('<loc>https://markbeam.app/brand-new</loc>') && ignored,
      detail: ignored ? 'listed, and no copy is kept in git' : 'public/sitemap.xml is tracked by git'
    });

    const toothless = [];
    for (const name of Object.keys(RULES)) {
      try {
        const broken = BREAKS[name]?.(site);
        if (!broken) {
          toothless.push(`${name}: no deliberate break defined`);
        } else if (RULES[name](build(broken)).length === 0) {
          toothless.push(`${name}: did not notice the break`);
        }
      } catch (error) {
        toothless.push(`${name}: ${error.message}`);
      }
    }
    checks.push({
      name: 'every rule fails when its page is broken on purpose',
      pass: toothless.length === 0,
      detail: toothless.length ? toothless.join('; ') : `${Object.keys(RULES).length} rules proved`
    });

    return checks;
  }
};
