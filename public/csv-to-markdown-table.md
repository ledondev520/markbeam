# CSV to Markdown table converter

Published 27 December 2026.

Paste CSV, or cells copied from Excel or Google Sheets, and get an aligned Markdown table. The conversion runs in your browser, and nothing you paste is uploaded.

## How do I change a table from Excel to Markdown?

Select the cells in Excel or Google Sheets, copy them, and paste them into the first box above. Copied cells are separated by tabs, which the converter recognises. Then choose *Copy the table* and paste the result into your Markdown file.

## Can I show a CSV file as a table in Markdown?

Not directly. Markdown has no way to load a CSV file, so the rows have to be written as a Markdown table first. Open the CSV file in a text editor, copy its contents and paste them above. If the data changes, convert it again.

## How special characters are handled

What the converter does with each kind of cell

| In your data | In the Markdown table |
| --- | --- |
| A comma inside quotes | Stays in the same cell |
| A pipe character | Written as `\\|`, so it does not start a new cell |
| A line break inside quotes | Written as `<br>` |
| An empty or missing cell | Left empty, so the columns stay in line |
| Semicolons between cells | Recognised when the first row has more of them than commas |

## Why does my table not show as a table?

Tables are an addition to the original Markdown, defined in [GitHub-Flavored Markdown](https://github.github.com/gfm/#tables-extension-), so some apps do not support them. If yours does, check that the second line is the row of dashes and that it has as many columns as the header. Some apps also need an empty line above the table.

Source: https://markbeam.app/csv-to-markdown-table
