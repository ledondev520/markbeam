# Markdown to PDF, without uploading the document

By [Sharjeel Faiq](https://github.com/sharjeelfaiq). Published 31 August 2026, updated 27 December 2026.

To turn Markdown into a PDF, open or paste the document in Markbeam, click *Export* and choose *PDF*. Your browser makes the file and downloads it, so the document is not uploaded. Page breaks fall between paragraphs, tables and other blocks.

## How do I convert a Markdown file to PDF?

Open your document in [the editor](https://markbeam.app/), click *Export* and pick *PDF*. The file downloads to your device.

1. Open or paste your Markdown.
2. Click *Export* in the toolbar and pick *PDF* — or press `Ctrl`+`S`, which goes straight there.
3. The button counts pages as it works; the file downloads when it reaches the last one.

Long documents take longer. In a test on 27 December 2026, 13 pages took about 2 seconds, 26 pages about 5 and 52 pages about 13. That was Chrome 159 on a desktop computer with an AMD Ryzen 5 3600 processor, using plain text with small tables. You can repeat it with [the script](https://github.com/sharjeelfaiq/markbeam/blob/main/scripts/time-pdf.mjs). Your own computer does the work, so its speed decides the time.

## How do page breaks work when converting Markdown to PDF?

Markbeam measures every paragraph, table, list and code block, and starts a new page when the next one does not fit ([the code](https://github.com/sharjeelfaiq/markbeam/blob/main/src/export/pdf.js)). A block that fits on one page is never cut. A block taller than a page has to be split. A heading moves to the next page together with the block under it.

The PDF export has no marker for forcing a page break, but printing does: put `<div style="break-after: page"></div>` on its own line, press `Ctrl`+`P` and save as PDF from the print dialog.

Diagrams are turned into images before the page is drawn, so a wide [Mermaid diagram](https://markbeam.app/mermaid-diagrams) keeps its right-hand side.

## What the PDF looks like

The PDF has A4 pages in light colours at a fixed width, so the same document gives the same pages whatever your theme or window size. Each page is an image, which means its text cannot be selected or searched.

- **Links:** web and email links can be clicked, and entries in a `[TOC]` list jump to the right page.
- **Selectable text:** press `Ctrl`+`P` and save as PDF from the print dialog instead.
- **Custom preview CSS:** left out, because a rule the export cannot read would produce a blank file.

## Other ways out

Print the document if you need selectable text, or export it as a web page, a Word file or the original Markdown. All of them are on the *Export* button except printing.

What each format keeps

| Format | Text can be selected | Links can be clicked |
| --- | --- | --- |
| PDF | No | Yes |
| Print to PDF, `Ctrl`+`P` | Yes | Yes |
| [Slides as PDF](https://markbeam.app/markdown-slides) | No | No |
| HTML file | Yes | Yes |
| Word (`.doc`) | Yes | Yes |
| Markdown | Yes, as source | Yes, once it is formatted |

If you only need to read the file, start with the [viewer](https://markbeam.app/markdown-viewer).

Source: https://markbeam.app/markdown-to-pdf
