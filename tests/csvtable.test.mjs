import { URL as BASE_URL, withPage } from './lib.mjs';
import { convert, detectDelimiter } from '../public/csv-to-markdown-table.js';

/* The CSV to Markdown table page (MB-055): the conversion on its own, then the page around it. */

const CASES = [
  ['a comma inside quotes stays in its cell', 'a,b\n"x, y",2', '| a    | b   |\n| ---- | --- |\n| x, y | 2   |'],
  ['a doubled quote becomes one', 'a\n"say ""hi"""', '| a        |\n| -------- |\n| say "hi" |'],
  ['cells copied from a spreadsheet are split at tabs', 'a\tb\n1,5\t2', '| a   | b   |\n| --- | --- |\n| 1,5 | 2   |'],
  ['a pipe is escaped', 'a,b\nx|y,2', '| a    | b   |\n| ---- | --- |\n| x\\|y | 2   |'],
  ['a line break inside quotes becomes <br>', 'a,b\n"1\n2",3', '| a      | b   |\n| ------ | --- |\n| 1<br>2 | 3   |'],
  ['empty and missing cells keep the columns in line', 'a,b,c\n1,,\n2', '| a   | b   | c   |\n| --- | --- | --- |\n| 1   |     |     |\n| 2   |     |     |'],
  ['Windows line endings and blank rows are ignored', 'a,b\r\n\r\n1,2\r\n', '| a   | b   |\n| --- | --- |\n| 1   | 2   |'],
  ['nothing in, nothing out', '  \n', '']
];

export const suite = {
  name: 'csv table',
  async run() {
    const checks = CASES.map(([name, input, expected]) => {
      const actual = convert(input);
      return { name, pass: actual === expected, detail: actual === expected ? '' : JSON.stringify(actual) };
    });
    checks.push({
      name: 'semicolons are recognised when the first row uses them',
      pass: detectDelimiter('a;b;c\n1,5;2;3') === ';' && detectDelimiter('a,b;c,d') === ',',
      detail: ''
    });

    return withPage(async (page, errors) => {
      const requests = [];
      await page.goto(new URL('csv-to-markdown-table.html', BASE_URL).href, { waitUntil: 'networkidle0' });
      page.on('request', (request) => requests.push(request.url()));

      const valueOf = (selector) => page.$eval(selector, (el) => el.value);
      checks.push({
        name: 'the example is converted on arrival',
        pass: (await valueOf('#table')).startsWith('| Item     | Price | Note'),
        detail: (await valueOf('#table')).split('\n')[0]
      });

      // Keyboard only, from the box to the button.
      await page.focus('#csv');
      await page.keyboard.down('Control');
      await page.keyboard.press('KeyA');
      await page.keyboard.up('Control');
      await page.keyboard.type('name,age\nSam,41');
      const typed = await valueOf('#table');
      await page.keyboard.press('Tab');
      await page.keyboard.press('Space');
      const headerless = await valueOf('#table');
      checks.push({
        name: 'typing converts at once, and the header option can be reached with Tab',
        pass: typed.startsWith('| name | age |') && headerless.startsWith('|      |     |'),
        detail: headerless.split('\n')[0]
      });
      const status = await page.$eval('#table-status', (el) => el.textContent);
      checks.push({ name: 'the size is announced', pass: status === '2 rows, 2 columns', detail: status });
      checks.push({
        name: 'converting makes no request',
        pass: requests.length === 0,
        detail: requests.join(', ')
      });
      checks.push({ name: 'no console errors', pass: errors.length === 0, detail: errors[0] });
      return checks;
    });
  }
};
