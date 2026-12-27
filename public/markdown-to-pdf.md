# Markdown to PDF, without uploading the document

By [Sharjeel Faiq](https://github.com/sharjeelfaiq). Published 31 August 2026, updated 27 December 2026.

To turn Markdown into a PDF, open or paste the document in Markbeam, click *Export* and choose *PDF*. Your browser makes the file and downloads it, so the document is not uploaded. Page breaks fall between paragraphs, tables and other blocks.

## How do I convert a Markdown file to PDF?

Open your document in [the editor](https://markbeam.app/), click *Export* and pick *PDF*. The file downloads to your device.

1. Open or paste your Markdown.
2. Click *Export* in the toolbar and pick *PDF* — or press `Ctrl`+`S`, which goes straight there.
3. The button counts pages as it works; the file downloads when it reaches the last one.

Long documents take longer. On one laptop, 18 pages took about 3 seconds, 35 pages about 5 and 69 pages about 20. Your own computer does the work, so its speed decides the time.

## How do page breaks work when converting Markdown to PDF?

Markbeam measures every paragraph, table, list and code block, and starts a new page when the next one does not fit. A block that fits on one page is never cut. A block taller than a page has to be split.

The PDF export has two limits here. A heading can be left as the last line of a page, and there is no marker for forcing a page break. Printing handles both: put `<div style="break-after: page"></div>` on its own line, press `Ctrl`+`P` and save as PDF from the print dialog.

Diagrams are turned into images before the page is drawn, so a wide [Mermaid diagram](https://markbeam.app/mermaid-diagrams) keeps its right-hand side.

## What the PDF looks like

The PDF has A4 pages in light colours at a fixed width, so the same document gives the same pages whatever your theme or window size. Each page is an image, which means its text cannot be selected or searched.

- **Links:** entries in a `[TOC]` list jump to the right page. Other links are drawn but cannot be clicked.
- **Selectable text and working links:** press `Ctrl`+`P` and save as PDF from the print dialog instead.
- **Custom preview CSS:** left out, because a rule the export cannot read would produce a blank file.

## Other ways out

Print the document if you need selectable text, or export it as a web page, a Word file or the original Markdown. All of them are on the *Export* button except printing.

What each format keeps

| Format | Text can be selected | Links can be clicked |
| --- | --- | --- |
| PDF | No | Only `[TOC]` entries |
| Print to PDF, `Ctrl`+`P` | Yes | Yes |
| [Slides as PDF](https://markbeam.app/markdown-slides) | No | No |
| HTML file | Yes | Yes |
| Word (`.doc`) | Yes | Yes |
| Markdown | Yes, as source | Yes, once it is formatted |

If you only need to read the file, start with the [viewer](https://markbeam.app/markdown-viewer).

Source: https://markbeam.app/markdown-to-pdf
