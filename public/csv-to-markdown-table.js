/*
 * CSV or copied spreadsheet cells to a Markdown table (MB-055).
 *
 * A file of its own because the security policy blocks inline scripts, and plain JavaScript
 * because `public/` is copied without being built. The first half has no DOM in it, so
 * `tests/csvtable.test.mjs` can import it directly. Nothing here makes a request.
 */

/** Spreadsheets copy cells with tabs. For the rest, the character the first row uses most. */
export const detectDelimiter = (text) => {
  const counts = { '\t': 0, ',': 0, ';': 0 };
  let quoted = false;
  for (const character of text) {
    if (character === '"') {
      quoted = !quoted;
    } else if (!quoted && character === '\n') {
      break;
    } else if (!quoted && character in counts) {
      counts[character] += 1;
    }
  }
  if (counts['\t'] > 0) {
    return '\t';
  }
  return counts[';'] > counts[','] ? ';' : ',';
};

/** Rows of cells. A quoted cell may hold the delimiter, a line break, or a doubled quote. */
export const parseRows = (source, delimiter = detectDelimiter(source)) => {
  const text = source.replace(/\r\n?/g, '\n');
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;

  for (let i = 0; i < text.length; i += 1) {
    const character = text[i];
    if (quoted) {
      if (character !== '"') {
        cell += character;
      } else if (text[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else {
        quoted = false;
      }
    } else if (character === '"' && cell.trim() === '') {
      quoted = true;
      cell = '';
    } else if (character === delimiter) {
      row.push(cell);
      cell = '';
    } else if (character === '\n') {
      rows.push([...row, cell]);
      row = [];
      cell = '';
    } else {
      cell += character;
    }
  }
  rows.push([...row, cell]);
  return rows.filter((cells) => cells.some((value) => value.trim() !== ''));
};

/* A pipe would start a new cell and a line break would end the table, so neither goes in raw. */
const safeCell = (value) =>
  value.trim().replace(/\|/g, '\\|').replace(/\s*\n\s*/g, '<br>');

export const toMarkdownTable = (rows, { firstRowIsHeader = true } = {}) => {
  if (rows.length === 0) {
    return '';
  }
  const columns = Math.max(...rows.map((row) => row.length));
  const full = rows.map((row) => Array.from({ length: columns }, (_, i) => safeCell(row[i] ?? '')));
  const [head, ...body] = firstRowIsHeader ? full : [Array(columns).fill(''), ...full];
  const widths = Array.from({ length: columns }, (_, i) =>
    Math.max(3, ...[head, ...body].map((row) => row[i].length))
  );
  const line = (row) => `| ${row.map((value, i) => value.padEnd(widths[i])).join(' | ')} |`;
  return [line(head), line(widths.map((width) => '-'.repeat(width))), ...body.map(line)].join('\n');
};

export const convert = (text, options) => toMarkdownTable(parseRows(text), options);

const start = () => {
  const source = document.querySelector('#csv');
  const header = document.querySelector('#csv-header');
  const result = document.querySelector('#table');
  const copy = document.querySelector('#copy-table');
  const status = document.querySelector('#table-status');

  const update = () => {
    const rows = parseRows(source.value);
    result.value = toMarkdownTable(rows, { firstRowIsHeader: header.checked });
    copy.disabled = rows.length === 0;
    const columns = rows.length ? Math.max(...rows.map((row) => row.length)) : 0;
    const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
    status.textContent = rows.length ? `${count(rows.length, 'row')}, ${count(columns, 'column')}` : '';
  };

  source.addEventListener('input', update);
  header.addEventListener('change', update);
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(result.value);
      status.textContent = 'Table copied';
    } catch {
      result.select();
      status.textContent = 'Copying was blocked. The table is selected, so press Ctrl+C or Cmd+C.';
    }
  });
  update();
};

if (typeof document !== 'undefined') {
  start();
}
