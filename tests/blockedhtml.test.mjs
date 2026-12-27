import { withPage, ready } from './lib.mjs';

/*
 * HTML tags that GFM blocks (MB-099).
 *
 * A browser reads everything after an unclosed `<title>` as part of the title, so the rest of
 * the document vanished from the preview without a word. GitHub shows such a tag as text.
 */
export const suite = {
  name: 'blocked html',
  async run() {
    return withPage(async (page, errors) => {
      await ready(page);
      const seen = await page.evaluate(async () => {
        const { renderMarkdown } = await import('/src/markdown/index.js');
        const show = (markdown, mode) => {
          const box = document.body.appendChild(document.createElement('div'));
          box.innerHTML = renderMarkdown(markdown, mode);
          const result = {
            text: box.innerText.replace(/\s+/g, ' ').trim(),
            title: box.querySelector('svg title')?.textContent ?? null,
            unsafe: box.querySelectorAll('script, iframe').length
          };
          box.remove();
          return result;
        };
        return {
          block: ['title', 'textarea', 'style', 'xmp', 'iframe', 'noembed', 'noframes', 'script', 'plaintext']
            .map((tag) => [tag, show(`Before\n\n<${tag}>\n\nAfter`)]),
          inline: show('A <title> in a sentence, and the end.'),
          svg: show('<svg viewBox="0 0 9 9"><title>Name</title><path d="M0 0h9"/></svg>\n\nAfter'),
          style: show('<style>.x { color: red }</style>\n\nAfter'),
          code: show('`<title>` is a tag'),
          later: show('The <title> tag.\n\nMiddle.\n\nThen </title> ends it.'),
          commonmark: show('Before\n\n<title>\n\nAfter', 'commonmark'),
          ms: (() => {
            const hostile = '<title '.repeat(100000);
            const start = performance.now();
            renderMarkdown(`<div>\n${hostile}\n</div>`);
            return Math.round(performance.now() - start);
          })()
        };
      });

      const lost = seen.block.filter(([tag, { text }]) => text !== `Before <${tag}> After`);
      const unsafe = seen.block.filter(([, result]) => result.unsafe > 0);
      return [
        {
          name: 'an unclosed blocked tag is shown as text and hides nothing',
          pass: lost.length === 0,
          detail: lost.map(([tag, { text }]) => `${tag}: ${JSON.stringify(text)}`).join(', ') || 'all nine'
        },
        {
          name: 'the same holds inside a sentence',
          pass: seen.inline.text === 'A <title> in a sentence, and the end.',
          detail: JSON.stringify(seen.inline.text)
        },
        {
          name: 'none of them becomes a real element',
          pass: unsafe.length === 0,
          detail: unsafe.map(([tag]) => tag).join(', ') || 'no script or iframe'
        },
        {
          name: 'a complete element is left alone',
          pass: seen.svg.title === 'Name' && seen.svg.text === 'After' && seen.style.text === 'After',
          detail: `svg title ${seen.svg.title}, after style ${JSON.stringify(seen.style.text)}`
        },
        {
          name: 'code still shows the tag once',
          pass: seen.code.text === '<title> is a tag',
          detail: JSON.stringify(seen.code.text)
        },
        {
          name: 'a closing tag in a later paragraph hides nothing',
          pass: seen.later.text === 'The <title> tag. Middle. Then ends it.',
          detail: JSON.stringify(seen.later.text)
        },
        {
          name: 'CommonMark mode keeps the text too',
          pass: seen.commonmark.text === 'Before <title> After',
          detail: JSON.stringify(seen.commonmark.text)
        },
        {
          name: 'a hundred thousand unclosed tags do not hang the page',
          pass: seen.ms < 3000,
          detail: `${seen.ms} ms`
        },
        { name: 'no console errors', pass: errors.length === 0, detail: errors.join('; ') || 'clean' }
      ];
    });
  }
};
