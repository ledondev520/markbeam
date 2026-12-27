import { decode, ORIGIN } from '../tests/siteRules.mjs';

/*
 * The static pages as Markdown (MB-074). Covers the tags those pages use and throws on any
 * other block, so a new kind of content cannot vanish from the copy unnoticed.
 */

const inline = (html) =>
  decode(
    html
      .replace(/<code>([\s\S]*?)<\/code>/g, (_, code) => (code.includes('`') ? `\`\` ${code} \`\`` : `\`${code}\``))
      .replace(/<\/?strong>/g, '**')
      .replace(/<\/?em>/g, '*')
      .replace(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g, (_, href, text) =>
        `[${text.trim()}](${href.startsWith('/') ? ORIGIN + href : href})`
      )
      .replace(/<[^>]+>/g, '')
  )
    .replace(/\s+/g, ' ')
    .trim();

const cells = (row) =>
  [...row.matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/g)].map(([, cell]) => inline(cell).replace(/\|/g, '\\|'));

const table = (html) => {
  const caption = html.match(/<caption>([\s\S]*?)<\/caption>/)?.[1];
  const [head, ...rows] = [...html.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map(([, row]) => cells(row));
  const line = (row) => `| ${row.join(' | ')} |`;
  const grid = [line(head), line(head.map(() => '---')), ...rows.map(line)].join('\n');
  return caption ? `${inline(caption)}\n\n${grid}` : grid;
};

const items = (html, mark) =>
  [...html.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map(([, item], index) => `${mark(index)} ${inline(item)}`).join('\n');

const BLOCKS = {
  h1: (inner) => `# ${inline(inner)}`,
  h2: (inner) => `## ${inline(inner)}`,
  h3: (inner) => `### ${inline(inner)}`,
  p: inline,
  ul: (inner) => items(inner, () => '-'),
  ol: (inner) => items(inner, (index) => `${index + 1}.`),
  table,
  blockquote: (inner) => `> ${inline(inner)}`,
  // Fences inside the example use three backticks, so the block around them uses four.
  pre: (inner) => `\`\`\`\`markdown\n${decode(inner.replace(/<\/?code[^>]*>/g, ''))}\n\`\`\`\``
};

export const pageToMarkdown = ({ file, html, url }) => {
  const main = html
    .match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1]
    // A form has nothing to say in a text copy; the page's own words around it are kept.
    .replace(/<noscript>[\s\S]*?<\/noscript>|<div class="tool">[\s\S]*?<\/div>/g, '')
    .replace(/<img\b[^>]*>/g, '')
    .replace(/<a class="cta"[\s\S]*?<\/a>/g, '');
  const parts = [];
  let rest = main.trim();
  while (rest) {
    const [whole, tag, inner] = rest.match(/^<(\w+)\b[^>]*>([\s\S]*?)<\/\1>/) || [];
    if (!BLOCKS[tag]) {
      throw new Error(`${file}: no Markdown for ${rest.slice(0, 60)}`);
    }
    parts.push(BLOCKS[tag](inner));
    rest = rest.slice(whole.length).trim();
  }
  parts.push(`Source: ${url}`);
  return `${parts.join('\n\n')}\n`;
};
