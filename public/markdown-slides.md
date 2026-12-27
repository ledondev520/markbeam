# Slides from a Markdown file, in the browser

By [Sharjeel Faiq](https://github.com/sharjeelfaiq). Published 31 August 2026, updated 27 December 2026.

To make slides from a Markdown file, put three dashes on a line of their own between slides, with a blank line above them. Then present the deck full-screen from the browser, or export it as a PDF with one landscape page per slide.

## How do I make slides from Markdown?

Write each slide as normal Markdown and separate slides with `---`, like this:

````markdown
# The problem

Nobody reads a 40-page document.

---

# The shape of a fix

- One idea per slide
- Diagrams where words get long
````

Lists, tables, code with syntax highlighting, images, maths and [Mermaid diagrams](https://markbeam.app/mermaid-diagrams) all work on a slide. Each slide is a copy of the preview, so it looks the same as it did while you were writing.

## Presenting

Press `Ctrl`+`K`, choose *Present slides…*, and move with the arrow keys:

1. `Ctrl`+`K` → *Present slides…*
2. `→`, `Space` or `Page Down` to advance; `←` or `Page Up` to go back; `Home` and `End` to jump to either end.
3. `Esc` leaves, and the cursor goes back where it was.

Markbeam asks the browser for full screen. If the browser refuses, the deck fills the window instead.

## Exporting the deck

Click *Export* and choose *Slides as PDF*. You get one landscape A4 page per slide, always in light colours, and each slide is scaled to fit its page. As with the [document export](https://markbeam.app/markdown-to-pdf), your browser makes the file and the pages are images.

## When three dashes do not start a slide

Three dashes start a new slide only where Markdown draws a [horizontal line](https://spec.commonmark.org/0.31.2/#thematic-breaks). Inside a code block they stay part of the code, and directly under a line of text they turn that line into a heading. Leave a blank line above the dashes to be sure of a new slide.

Source: https://markbeam.app/markdown-slides
