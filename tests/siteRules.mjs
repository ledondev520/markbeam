/*
 * Rules every page of the site has to satisfy (MB-090).
 *
 * Pure: strings in, a list of problems out. No browser, no network and no file access, so
 * `tests/pages.test.mjs` can feed it the real pages *and* deliberately broken copies of them.
 * The second half is the point. A rule nobody has watched fail is a rule nobody knows works,
 * and this repo has shipped that mistake more than once.
 *
 * Pages are found by the caller from what is on disk, never from a typed list. A list is what
 * let `tests/seo.test.mjs` keep passing for a page nobody had added to it.
 */

export const ORIGIN = 'https://markbeam.app';

/** Pages that are served but must stay out of the index, and so out of the sitemap. */
export const NOINDEX_FILES = new Set(['404.html']);

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

export const decode = (text) =>
  String(text)
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&([a-z]+);/gi, (whole, name) => ENTITIES[name.toLowerCase()] ?? whole);

export const textOf = (html) =>
  decode(String(html).replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .replace(/ ([.,;:!?)])/g, '$1')
    .trim();

const withoutComments = (html) => html.replace(/<!--[\s\S]*?-->/g, '');

const attributesOf = (tag) => {
  const found = {};
  for (const [, name, , double, single] of tag.matchAll(
    /([\w:-]+)\s*=\s*("([^"]*)"|'([^']*)')/g
  )) {
    found[name.toLowerCase()] = decode(double ?? single ?? '');
  }
  return found;
};

/** The clean URL a file is published under: `about.html` answers at `/about`. */
export const urlFor = (file) =>
  file === 'index.html' ? `${ORIGIN}/` : `${ORIGIN}/${file.replace(/\.html$/, '')}`;

export const parsePage = (file, source) => {
  const html = withoutComments(source);
  const metas = [...html.matchAll(/<meta\b[^>]*>/gi)].map(([tag]) => attributesOf(tag));
  const metaOf = (key) =>
    metas.find((entry) => entry.name === key || entry.property === key)?.content ?? null;

  // Scripts and styles hold text that looks like markup; headings and links are read without them.
  const markup = html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '');

  return {
    file,
    url: urlFor(file),
    html,
    title: decode(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? '').trim(),
    meta: metaOf,
    canonical:
      [...html.matchAll(/<link\b[^>]*>/gi)]
        .map(([tag]) => attributesOf(tag))
        .find((entry) => entry.rel === 'canonical')?.href ?? null,
    headings: [...markup.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map(
      ([, level, inner]) => ({ level: Number(level), text: textOf(inner) })
    ),
    images: [...markup.matchAll(/<img\b[^>]*>/gi)].map(([tag]) => attributesOf(tag)),
    links: [...markup.matchAll(/<a\b[^>]*>/gi)]
      .map(([tag]) => attributesOf(tag).href)
      .filter((href) => typeof href === 'string'),
    schema: [
      ...html.matchAll(/<script\b[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)
    ].map(([, body]) => {
      try {
        return { data: JSON.parse(body) };
      } catch (error) {
        return { error: error.message };
      }
    })
  };
};

/** `/about`, `/about#x` and `https://markbeam.app/about` all name the same page. */
const internalPath = (href) => {
  const local = href.startsWith(ORIGIN) ? href.slice(ORIGIN.length) || '/' : href;
  return local.startsWith('/') && !local.startsWith('//') ? local.replace(/[?#].*$/, '') : null;
};

/*
 * Each rule returns the problems it found, as sentences that name the file. `site` carries the
 * parsed pages plus the text of the files that have to agree with them.
 */
export const RULES = {
  'every page has its own title': ({ pages }) => {
    const seen = new Map();
    return pages.flatMap(({ file, title }) => {
      if (!title) {
        return [`${file} has no title`];
      }
      const twin = seen.get(title);
      seen.set(title, file);
      return twin ? [`${file} repeats the title of ${twin}`] : [];
    });
  },

  'every page has its own description': ({ pages }) => {
    const seen = new Map();
    return pages.flatMap(({ file, meta }) => {
      const description = meta('description');
      if (!description) {
        return [`${file} has no description`];
      }
      const twin = seen.get(description);
      seen.set(description, file);
      return twin ? [`${file} repeats the description of ${twin}`] : [];
    });
  },

  'every indexable page names itself as canonical': ({ pages }) =>
    pages
      .filter(({ file }) => !NOINDEX_FILES.has(file))
      .filter(({ canonical, url }) => canonical !== url)
      .map(({ file, canonical, url }) => `${file} says ${canonical}, expected ${url}`),

  'only the listed pages are noindex': ({ pages }) =>
    pages.flatMap(({ file, meta }) => {
      const blocked = /noindex/i.test(meta('robots') || '');
      return blocked === NOINDEX_FILES.has(file)
        ? []
        : [`${file} is ${blocked ? 'noindex but not listed' : 'listed as noindex but is not'}`];
    }),

  'every page has one h1 and skips no heading level': ({ pages }) =>
    pages.flatMap(({ file, headings }) => {
      const problems = [];
      const tops = headings.filter(({ level }) => level === 1).length;
      if (tops !== 1) {
        problems.push(`${file} has ${tops} h1 headings`);
      }
      headings.forEach(({ level, text }, index) => {
        const previous = index === 0 ? 0 : headings[index - 1].level;
        if (level > previous + 1) {
          problems.push(`${file} jumps from h${previous} to h${level} at "${text}"`);
        }
      });
      return problems;
    }),

  'every image has alt text, width and height': ({ pages }) =>
    pages.flatMap(({ file, images }) =>
      images
        .filter(({ alt, width, height }) => alt === undefined || !width || !height)
        .map(({ src }) => `${file}: ${src}`)
    ),

  'social tags match the page they are on': ({ pages, files }) =>
    pages
      .filter(({ file }) => !NOINDEX_FILES.has(file))
      .flatMap(({ file, meta, url }) => {
        const problems = [];
        for (const key of ['og:title', 'og:description', 'og:type']) {
          if (!meta(key)) {
            problems.push(`${file} has no ${key}`);
          }
        }
        if (meta('og:url') !== url) {
          problems.push(`${file} has og:url ${meta('og:url')}`);
        }
        const image = internalPath(meta('og:image') || '');
        if (!image || !files.has(image.slice(1))) {
          problems.push(`${file} has og:image ${meta('og:image')}, which is not in public/`);
        }
        return problems;
      }),

  'structured data parses': ({ pages }) =>
    pages.flatMap(({ file, schema }) =>
      schema.filter(({ error }) => error).map(({ error }) => `${file}: ${error}`)
    ),

  'the sitemap lists exactly the indexable pages': ({ pages, sitemap }) => {
    const listed = [...withoutComments(sitemap).matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, u]) => u);
    const expected = pages.filter(({ file }) => !NOINDEX_FILES.has(file)).map(({ url }) => url);
    return [
      ...expected.filter((url) => !listed.includes(url)).map((url) => `missing ${url}`),
      ...listed.filter((url) => !expected.includes(url)).map((url) => `lists ${url}, not a page`),
      ...listed.filter((url, i) => listed.indexOf(url) !== i).map((url) => `lists ${url} twice`)
    ];
  },

  'every internal link has something to point at': ({ pages, files }) => {
    const known = new Set(pages.map(({ url }) => internalPath(url)));
    return pages.flatMap(({ file, links }) =>
      links
        .map(internalPath)
        .filter((path) => path !== null)
        .filter((path) => !known.has(path) && !files.has(path.slice(1)))
        .map((path) => `${file} links to ${path}`)
    );
  },

  /*
   * Without this Vercel serves `/about/` and `/about` as two pages with the same content
   * (MB-004). It is a host setting, so the dev server cannot show the duplicate.
   */
  'each page answers at one URL only': ({ vercel }) => [
    ...(vercel.cleanUrls === true ? [] : ['vercel.json does not set cleanUrls']),
    ...(vercel.trailingSlash === false ? [] : ['vercel.json does not set trailingSlash to false'])
  ],

  'the deploy smoke test covers every indexable page': ({ pages, workflow }) => {
    const covered = new Set(
      [...workflow.matchAll(/^\s*paths="([^"]*)"/gm)].flatMap(([, list]) => list.split(/\s+/))
    );
    return pages
      .filter(({ file }) => file !== 'index.html' && !NOINDEX_FILES.has(file))
      .map(({ file }) => file.replace(/\.html$/, ''))
      .filter((slug) => !covered.has(slug))
      .map((slug) => `ci.yml does not check /${slug}`);
  }
};

export const checkSite = (site) =>
  Object.entries(RULES).map(([name, rule]) => ({ name, problems: rule(site) }));
