import { seedDocument, withPage, ready } from '../tests/lib.mjs';

/*
 * How long a PDF export takes, for the numbers on /markdown-to-pdf (MB-072).
 *
 *   npm run dev                      in one terminal
 *   node scripts/time-pdf.mjs        in another, with nothing else running
 *
 * Documents are plain sections with a heading, two paragraphs, a list and a table. The first
 * export is thrown away, because it also downloads the export code. Prints the middle of three.
 */
const section = (i) => `## Section ${i}

${'This sentence is here to fill the page with ordinary text. '.repeat(6)}

${'A second paragraph follows, a little shorter than the first. '.repeat(4)}

- first point
- second point

| Item | Value |
| --- | --- |
| One | ${i} |
| Two | ${i * 2} |
`;

const document = (sections) => Array.from({ length: sections }, (_, i) => section(i + 1)).join('\n');

const exportOnce = (page) =>
  page.evaluate(async () => {
    const { exportPreviewToPdf } = await import('/src/export/pdf.js');
    const started = performance.now();
    const { pages } = await exportPreviewToPdf({ title: 'timing' });
    return { pages, seconds: (performance.now() - started) / 1000 };
  });

await withPage(async (page) => {
  console.log(await page.browser().version());
  for (const sections of [26, 52, 104]) {
    await seedDocument(page, document(sections));
    await page.reload({ waitUntil: 'load' });
    await ready(page);
    await exportOnce(page);
    const runs = [];
    for (let i = 0; i < 3; i += 1) {
      runs.push(await exportOnce(page));
    }
    const seconds = runs.map((run) => run.seconds).sort((a, b) => a - b);
    console.log(`${runs[0].pages} pages: ${seconds.map((s) => s.toFixed(1)).join(' / ')} s, middle ${seconds[1].toFixed(1)}`);
  }
});
