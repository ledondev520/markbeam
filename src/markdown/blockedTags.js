/*
 * Tags that make a browser treat what follows as something other than page content (MB-099).
 *
 * After an unclosed `<title>` or `<script>`, the browser reads the rest of the document as that
 * element's text, and the sanitiser then removes the element with everything in it. A document
 * that only mentioned the tag lost all its text from there on. GFM's answer is to show these
 * nine tags as text; Markbeam does so only when the tag is not closed, so a `<title>` inside an
 * inline SVG and a complete `<style>` keep working.
 *
 * "Closed" means before the end of the paragraph, list item or cell. Otherwise a `</title>`
 * mentioned three paragraphs later would still hide everything between the two.
 *
 * This runs before DOMPurify, never after it: it is about losing text, not about safety.
 */
const BLOCKED = 'title|textarea|style|xmp|iframe|noembed|noframes|script|plaintext';
const TAG = new RegExp(`<(?:(/?)(${BLOCKED})|/(?:p|li|h[1-6]|t[dh]|d[td]))(?=[\\s/>]|$)`, 'gi');

export const showUnclosedTags = (html) => {
  const tags = [...html.matchAll(TAG)];
  const closed = new Set();
  const escapeAt = [];

  // From the end, so that one pass knows what each opening tag is followed by.
  for (let i = tags.length - 1; i >= 0; i -= 1) {
    const [, slash, name] = tags[i];
    if (!name) {
      closed.clear();
    } else if (slash) {
      closed.add(name.toLowerCase());
    } else if (!closed.has(name.toLowerCase())) {
      escapeAt.push(tags[i].index);
    }
  }

  let result = '';
  let from = 0;
  for (const index of escapeAt.reverse()) {
    result += `${html.slice(from, index)}&lt;`;
    from = index + 1;
  }
  return result + html.slice(from);
};
