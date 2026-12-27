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

/*
 * What Markbeam is, in one sentence (MB-069). Search engines and AI assistants quote whichever
 * sentence says it, so there is one, and it is the same everywhere.
 */
export const DEFINITION =
  'Markbeam is a free, open source Markdown editor and viewer that runs in the browser, made for people who write or read .md files and want to keep them on their own device.';

/** Pages that have to carry the definition word for word. */
export const DEFINITION_FILES = ['index.html', 'about.html'];

/** Other places that introduce Markbeam, which directories and assistants also read (MB-071). */
export const DEFINITION_ELSEWHERE = ['public/manifest.webmanifest', 'package.json', 'README.md'];

/** Pages that are served but must stay out of the index, and so out of the sitemap. */
export const NOINDEX_FILES = new Set(['404.html']);

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

export const decode = (text) =>
  String(text)
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&([a-z]+);/gi, (whole, name) => ENTITIES[name.toLowerCase()] ?? whole);

/** Visible text. Inline tags vanish; anything else ends a word. */
export const textOf = (html) =>
  decode(
    String(html)
      .replace(/<\/?(a|abbr|b|code|em|i|kbd|span|strong|time)\b[^>]*>/gi, '')
      .replace(/<[^>]*>/g, ' ')
  )
    .replace(/\s+/g, ' ')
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

/** Each heading with the text that follows it, up to the next heading or the end of the block. */
const sectionsOf = (markup) =>
  [
    ...markup.matchAll(
      /<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>([\s\S]*?)(?=<h[1-6]\b|<a class="cta"|<\/main>|$)/gi
    )
  ].map(([, level, heading, body]) => ({
    level: Number(level),
    heading: textOf(heading),
    body: textOf(body)
  }));

/** Every node of a page's structured data, whether it is one object or an `@graph`. */
export const nodesOf = ({ schema }) =>
  schema.flatMap(({ data }) => (data ? data['@graph'] || [data] : []));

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
    text: textOf(markup),
    title: decode(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? '').trim(),
    meta: metaOf,
    canonical:
      [...html.matchAll(/<link\b[^>]*>/gi)]
        .map(([tag]) => attributesOf(tag))
        .find((entry) => entry.rel === 'canonical')?.href ?? null,
    headings: [...markup.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map(
      ([, level, inner]) => ({ level: Number(level), text: textOf(inner) })
    ),
    sections: sectionsOf(markup),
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

  'the definition is identical wherever it appears': ({ pages }) =>
    pages
      .filter(({ file }) => DEFINITION_FILES.includes(file))
      .filter(({ text }) => !text.includes(DEFINITION))
      .map(({ file }) => `${file} does not carry the definition`),

  'FAQ markup says exactly what the page says': ({ pages }) =>
    pages.flatMap((page) => {
      const marked = nodesOf(page)
        .filter((node) => [node['@type']].flat().includes('FAQPage'))
        .flatMap((node) => node.mainEntity || []);
      if (marked.length === 0) {
        return [];
      }
      const problems = marked.flatMap(({ name, acceptedAnswer }) => {
        const visible = page.sections.find(({ heading }) => heading === name);
        if (!visible) {
          return [`${page.file} marks up "${name}", which is not on the page`];
        }
        return visible.body === acceptedAnswer?.text
          ? []
          : [`${page.file} marks up a different answer to "${name}"`];
      });
      const names = new Set(marked.map(({ name }) => name));
      const unmarked = page.sections
        .filter(({ level, heading }) => level > 1 && heading.endsWith('?') && !names.has(heading))
        .map(({ heading }) => `${page.file} shows "${heading}" without marking it up`);
      return [...problems, ...unmarked];
    }),

  'the homepage says who publishes the site': ({ pages, files }) => {
    const home = pages.find(({ file }) => file === 'index.html');
    const about = pages.find(({ file }) => file === 'about.html');
    const find = (type) => nodesOf(home).find((node) => [node['@type']].flat().includes(type));
    const [organization, website, founder] = ['Organization', 'WebSite', 'Person'].map(find);
    if (!organization || !website || !founder) {
      return ['index.html lacks an Organization, a WebSite or a Person'];
    }
    const logo = internalPath(organization.logo?.url || '');
    return [
      ...(organization.name === website.name ? [] : ['the organization and site names differ']),
      ...(organization.description === DEFINITION ? [] : ['the description is not the definition']),
      ...(logo && files.has(logo.slice(1)) ? [] : ['the logo is not a file in public/']),
      ...(organization.founder?.['@id'] === founder['@id'] ? [] : ['the founder is not linked']),
      ...(about.text.includes(founder.name) ? [] : ['/about does not name the founder']),
      ...organization.sameAs
        .filter((url) => !about.links.includes(url))
        .map((url) => `/about does not link to ${url}`)
    ];
  },

  'the preloaded editor is the one the app imports': ({ pages, editorSource, packageJson }) => {
    const home = pages.find(({ file }) => file === 'index.html').html;
    const preloaded = home.match(/rel="modulepreload"[^>]*href="([^"]+)"/)?.[1];
    const imported = editorSource.match(/from '(https:[^']+)'/)?.[1];
    const pinned = packageJson.devDependencies?.['monaco-editor'] ?? packageJson.dependencies?.['monaco-editor'];
    return [
      ...(preloaded === imported ? [] : [`index.html preloads ${preloaded}, the app imports ${imported}`]),
      ...(imported?.includes(`@${pinned.replace(/^[^\d]*/, '')}/`) ? [] : [`package.json pins ${pinned}`])
    ];
  },

  'the hub and the guides link to each other': ({ pages }) => {
    const hub = pages.find(({ file }) => file === 'guides.html');
    const guides = pages.filter(({ file }) => /^(csv-|markdown-|mermaid-)/.test(file));
    return [
      ...guides
        .filter(({ url }) => !hub?.links.includes(internalPath(url)))
        .map(({ file }) => `/guides does not link to ${file}`),
      ...guides.filter(({ links }) => !links.includes('/guides')).map(({ file }) => `${file} does not link to /guides`)
    ];
  },

  'no internal link goes through a redirect': ({ pages }) =>
    pages.flatMap(({ file, links }) =>
      links
        .map(internalPath)
        .filter((path) => path && (path.endsWith('.html') || (path !== '/' && path.endsWith('/'))))
        .map((path) => `${file} links to ${path}`)
    ),

  'titles and descriptions fit a search result': ({ pages }) =>
    pages.flatMap(({ file, title, meta }) => {
      const description = meta('description') || '';
      return [
        ...(title.length <= 60 ? [] : [`${file} has a title of ${title.length} characters`]),
        ...(description.length >= 130 && description.length <= 155
          ? []
          : [`${file} has a description of ${description.length} characters`]),
        ...(/\u2014/.test(title + description) ? [`${file} has an em dash in its title or description`] : [])
      ];
    }),

  'every page links the site icons': ({ pages, files }) =>
    pages.flatMap(({ file, html }) =>
      ['favicon.ico', 'favicon.svg', 'favicon-96.png', 'apple-touch-icon.png']
        .filter((icon) => !files.has(icon) || !html.includes(`href="/${icon}"`))
        .map((icon) => `${file} does not link ${icon}`)
    ),

  'structured data is one connected graph': (site) => {
    const { pages } = site;
    const indexable = pages.filter(({ file }) => !NOINDEX_FILES.has(file));
    const referencesIn = (value) =>
      Object.entries(value || {}).flatMap(([, inner]) => {
        if (!inner || typeof inner !== 'object') return [];
        const keys = Object.keys(inner);
        return keys.length === 1 && keys[0] === '@id' ? [inner['@id']] : referencesIn(inner);
      });
    return indexable.flatMap((page) => {
      const nodes = nodesOf(page);
      const defined = new Set(nodes.map((node) => node['@id']));
      // The app itself is described once, on the homepage.
      defined.add(`${ORIGIN}/#app`);
      return [
        ...(nodes.length ? [] : [`${page.file} has no structured data`]),
        ...nodes.filter((node) => !node['@id']).map((node) => `${page.file}: ${node['@type']} has no @id`),
        ...nodes.flatMap(referencesIn).filter((id) => !defined.has(id)).map((id) => `${page.file} refers to ${id}, which it does not define`)
      ];
    });
  },

  'the breadcrumb on the page matches its markup': ({ pages }) =>
    pages
      .filter(({ file }) => file !== 'index.html' && !NOINDEX_FILES.has(file))
      .flatMap((page) => {
        const visible = page.html.match(/<ol class="crumbs">([\s\S]*?)<\/ol>/)?.[1] || '';
        const shown = [...visible.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map(([, inner]) => ({
          name: textOf(inner),
          url: ORIGIN + (inner.match(/href="([^"]*)"/)?.[1] ?? internalPath(page.url))
        }));
        const marked = (nodesOf(page).find((node) => node['@type'] === 'BreadcrumbList')?.itemListElement || [])
          .map(({ name, item }) => ({ name, url: item }));
        return shown.length > 1 && JSON.stringify(shown) === JSON.stringify(marked)
          ? []
          : [`${page.file} shows ${shown.map(({ name }) => name).join(' / ') || 'none'}, marks up ${marked.map(({ name }) => name).join(' / ') || 'none'}`];
      }),

  'guides show an author and the dates in their markup': ({ pages }) =>
    pages.flatMap((page) => {
      const article = nodesOf(page).find((node) => node['@type'] === 'TechArticle');
      const isGuide = /^(markdown-|mermaid-)/.test(page.file);
      if (!article) {
        return isGuide ? [`${page.file} is not marked up as an article`] : [];
      }
      const line = page.html.match(/<p class="byline">([\s\S]*?)<\/p>/)?.[1] || '';
      const times = [...line.matchAll(/<time datetime="([^"]+)">([^<]+)<\/time>/g)];
      const author = nodesOf(page).find((node) => node['@id'] === article.author?.['@id']);
      const spoken = (date) =>
        new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
      const dates = times.map(([, date]) => date);
      return [
        ...(author && textOf(line).includes(author.name) ? [] : [`${page.file} does not show its author`]),
        ...(dates[0] === article.datePublished && dates.at(-1) === article.dateModified && dates.length
          ? []
          : [`${page.file} shows ${dates.join(', ') || 'no dates'}, marks up ${article.datePublished}, ${article.dateModified}`]),
        ...times.filter(([, date, words]) => spoken(date) !== words).map(([, date, words]) => `${page.file} writes ${date} as ${words}`)
      ];
    }),

  'social cards are complete on every page': ({ pages, imageSizes }) =>
    pages
      .filter(({ file }) => !NOINDEX_FILES.has(file))
      .flatMap(({ file, meta }) => {
        const size = imageSizes[internalPath(meta('og:image') || '')?.slice(1)];
        return [
          ...['og:site_name', 'og:image:alt'].filter((key) => !meta(key)).map((key) => `${file} has no ${key}`),
          ...(meta('twitter:card') === 'summary_large_image' ? [] : [`${file} has no large card`]),
          ...['title', 'description', 'image']
            .filter((key) => !meta(`twitter:${key}`) || meta(`twitter:${key}`) !== meta(`og:${key}`))
            .map((key) => `${file}: twitter:${key} differs from og:${key}`),
          ...(size === '1200x630' && `${meta('og:image:width')}x${meta('og:image:height')}` === size
            ? []
            : [`${file}: the image is ${size}, the tags say ${meta('og:image:width')}x${meta('og:image:height')}`])
        ];
      }),

  'every page starts with a link to its content': ({ pages }) =>
    pages
      .filter(({ file }) => file !== 'index.html')
      .filter(({ links, html }) => links[0] !== '#content' || !/<main id="content"/.test(html))
      .map(({ file }) => `${file} has no skip link`),

  'Markdown copies are kept out of search results': ({ files, vercel }) => {
    const rules = vercel.headers.filter(({ headers }) =>
      headers.some(({ key, value }) => key === 'X-Robots-Tag' && value === 'noindex')
    );
    return [...files]
      .filter((name) => name.endsWith('.md') || name === 'llms-full.txt')
      .filter((name) => !rules.some(({ source }) => new RegExp(`^${source}$`).test(`/${name}`)))
      .map((name) => `vercel.json does not send noindex for /${name}`);
  },

  'Markbeam is described with the same sentence outside the site too': ({ elsewhere }) =>
    DEFINITION_ELSEWHERE.filter((name) => !elsewhere[name]?.includes(DEFINITION)).map(
      (name) => `${name} does not say: ${DEFINITION}`
    ),

  'every page is within two clicks of the homepage, with two links to it': ({ pages }) => {
    const links = new Map(
      pages.map(({ url, links: hrefs }) => [
        internalPath(url),
        new Set(hrefs.map(internalPath).filter(Boolean))
      ])
    );
    const near = new Set([...links.get('/')]);
    for (const path of [...near]) {
      for (const next of links.get(path) ?? []) {
        near.add(next);
      }
    }
    return pages
      .filter(({ file }) => file !== 'index.html' && !NOINDEX_FILES.has(file))
      .map(({ url }) => internalPath(url))
      .flatMap((path) => {
        const inbound = [...links].filter(([from, to]) => from !== path && to.has(path)).length;
        return [
          ...(near.has(path) ? [] : [`${path} is more than two clicks from the homepage`]),
          ...(inbound < 2 ? [`${path} has ${inbound} page(s) linking to it`] : [])
        ];
      });
  },

  'published test results match the saved run': ({ pages, specResults }) => {
    const page = pages.find(({ file }) => file === 'markdown-support.html');
    return ['commonmark', 'gfm']
      .map((name) => `${specResults[name].passed} of ${specResults[name].total} passed`)
      .filter((claim) => !page.text.includes(claim))
      .map((claim) => `${page.file} does not say "${claim}"`);
  },

  'no page text uses an em dash': ({ pages }) =>
    pages
      .filter(({ html }) => {
        const body = withoutComments(html)
          .replace(/^[\s\S]*?<body\b/i, '<body')
          .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '');
        // Attributes count too: labels, tooltips and alt text are read by people.
        return decode(body).includes('\u2014');
      })
      .map(({ file }) => `${file} has an em dash in its text`),

  'schema text is plain, without HTML tags': ({ pages }) =>
    pages.flatMap((page) =>
      nodesOf(page)
        .flatMap((node) => [node.name, node.headline, node.description])
        .filter((text) => /<\/?[a-z]+>/i.test(text ?? ''))
        .map((text) => `${page.file} has a tag in its schema: ${text}`)
    ),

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
