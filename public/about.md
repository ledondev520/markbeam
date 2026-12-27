# Markbeam: an online Markdown editor with live preview

Published 28 August 2026, updated 27 December 2026.

Markbeam is a free, open source Markdown editor and viewer that runs in the browser, made for people who write or read .md files and want to keep them on their own device. Write on the left and watch it render on the right, with no account. Documents stay in your own browser unless you connect a GitHub or GitLab repository yourself.

## What it supports

- **[GitHub-Flavored Markdown](https://github.github.com/gfm/)** — tables, task lists, footnotes, strikethrough and bare autolinks, with a [CommonMark](https://commonmark.org/) mode when you need the stricter parser.
- **[Mermaid](https://mermaid.js.org/) diagrams** — flowcharts, sequence diagrams and the rest, rendered from fenced code blocks as you type.
- **LaTeX math** — inline and display formulas via [KaTeX](https://katex.org/).
- **GitHub-style callouts** — Note, Tip, Important, Warning and Caution blockquotes.
- **`==highlight==` and `:emoji:` shortcodes.**
- **Definition lists** — a term on one line, `: its definition` on the next, from [Markdown Extra](https://michelf.ca/projects/php-markdown/extra/).
- **`[TOC]`** — a contents list built from your headings, with links that work in the preview, the PDF, the HTML file and the Word export.
- **Typographic punctuation** — curly quotes, en dashes and ellipses, off until you switch it on, because it rewrites what you typed.
- **Local images** — paste or drop PNG, JPEG and WebP files. Large images are resized in your browser and embedded directly in the Markdown; they are never uploaded.
- **Table editing** — with the cursor in a table, add or remove rows and columns and cycle a column's alignment; the source is rewritten aligned, and a cell containing a pipe stays escaped.
- **Several documents** — grouped into folders, searchable across all of them at once, with an autosave history per document.
- **Editing a file on disk** — in Chrome and Edge, open a `.md` from a folder and save straight back to that file, instead of copying in and copying out. If it changed underneath you, Markbeam never overwrites it: both versions are kept and you choose. Browsers without the API are offered nothing that cannot work and keep the drop-and-download route.
- **The editing around the writing** — a formatting toolbar, find and replace, an outline for jumping between headings, three view modes on `Ctrl`+`1`/`2`/`3` with a draggable divider, scroll that keeps both panes together, and a command palette on `Ctrl`+`K` holding all of it.

## Getting the document out again

One **Export** button in the toolbar holds six of these — PDF, slides as PDF, an HTML file, rendered HTML on the clipboard, Word and Markdown — so none of them is reachable only by knowing a shortcut. Printing and share links are in the command palette.

- **PDF** — paginated so headings, tables, code blocks and diagrams are not sliced across a page break, unless one is taller than a page.
- **Print** — the document, not the application: no toolbar, no editor pane, and always on a light background whatever theme you use.
- **HTML** — a standalone file with its styles inlined, or copied to the clipboard with table borders intact so it survives a paste into an email.
- **Word (`.doc`)** and the original **Markdown** source.
- **Shareable links** — the document is compressed into the URL fragment, so it never touches a server.
- **Slides** — three dashes on their own line separate them. Present full-screen with the arrow keys, or export the deck as a PDF with one landscape page per slide.
- **Custom preview CSS** — your own stylesheet, scoped to the preview and carried into the HTML and Word exports. The PDF ignores it deliberately: that export rasterises the page, and CSS its renderer cannot read would produce a blank document rather than an error.
- **GitHub and GitLab** — save the open document to a repository you name, or open one from it, with a scoped token you supply. You can also publish to a secret or public **Gist**. Saving and opening are manual; automatic sync exists and is off until you switch it on, as described below.

## Reading a Markdown file

Markbeam is a viewer as well as an editor: drop a `.md` file anywhere on the window — or pick one from the command palette — and it renders immediately, with no upload step. `Ctrl`+`3` hides the editor and gives the rendered document the whole window, which is the closest thing here to a plain reader.

There are longer walkthroughs of the four things people most often arrive wanting: [opening and reading a `.md` file](https://markbeam.app/markdown-viewer), [exporting Markdown to PDF](https://markbeam.app/markdown-to-pdf), [Mermaid diagrams](https://markbeam.app/mermaid-diagrams), and [presenting a document as slides](https://markbeam.app/markdown-slides).

## Price and limits

Markbeam is free. There is no paid plan, no account and no limit on how many documents you write, beyond the space your browser allows. These are the limits that exist, and the code sets them: [documents](https://github.com/sharjeelfaiq/markbeam/blob/main/src/documentLimits.js), [images](https://github.com/sharjeelfaiq/markbeam/blob/main/src/images.js) and [earlier versions](https://github.com/sharjeelfaiq/markbeam/blob/main/src/history.js).

Limits in the current version

| What | Limit |
| --- | --- |
| Price | Free, with every feature included |
| One document | 1 MiB of text, including pasted images |
| Pasted images | PNG, JPEG or WebP, reduced to 300 KiB and 1600 pixels on the longest side |
| Images from other websites | Not shown on markbeam.app. Paste or drop the image instead |
| Earlier versions | 20 for each document, and 512 KiB for all documents together |
| Deleted documents | Treat a deletion as final. Restoring a document does not work reliably yet |
| Saving back to a file on disk | Only in browsers that support it, such as Chrome and Edge on a computer |
| Internet connection | Needed for the first visit, for features you have not used before, and for repositories and Gists |

## Your documents stay yours

Everything is held in your browser's local storage. There is no account, no third-party font CDN and no server that sees what you write. There are no visitor analytics and no cookies. The one measurement Markbeam takes is page speed, only while the editor shows its own welcome text. The [privacy page](https://markbeam.app/privacy) lists what those reports contain. Pasted and dropped images are processed and stored there too. Several documents can be kept side by side, and autosave history keeps earlier versions of each one.

**The one exception is a repository you connect yourself.** Saving and opening are manual: each one happens because you just asked for it. If you also switch on *automatic sync*, a document you have *already* saved to a repository is sent again when you stop typing — only that document, only after a change, and never one you have not saved there yourself. It is off until you turn it on, and turning it off stops it immediately. The rules are in [one short file](https://github.com/sharjeelfaiq/markbeam/blob/main/src/autoSync.js).

Markbeam never merges. If the file changed in the repository since you last wrote it, your version and theirs are both kept as separate documents and you choose — nothing is overwritten on either side.

The token you supply is kept only until the tab closes, unless you tick *remember on this device*. It is sent as an authorisation header and never in a web address, so it stays out of your browser history and out of anyone's logs. [This file](https://github.com/sharjeelfaiq/markbeam/blob/main/src/remoteAuth.js) is the only one that handles it.

## Open source

Markbeam is made by [Sharjeel Faiq](https://github.com/sharjeelfaiq). It is licensed under [**AGPL-3.0**](https://github.com/sharjeelfaiq/markbeam/blob/main/LICENSE), and [all of its code is public](https://github.com/sharjeelfaiq/markbeam). The *Source* link in the status bar goes straight to the code. That link is not a courtesy: the licence obliges anyone running a modified Markbeam as a service to offer their own users the source of their version, and a link in the interface is how that obligation is met. So every claim on this page is one you can check against the code rather than take on trust.

## Questions people actually ask

### Is Markbeam free?

Yes. Markbeam costs nothing, has no paid plan and needs no account. The source code is open under the AGPL-3.0 licence.

### Does Markbeam work offline?

Yes, after the first visit. A service worker keeps what you have already loaded, so the editor opens again without a connection, with your documents intact. You can also install it as an app that opens in its own window.

Anything you have never used needs one online run first, such as PDF export or syntax highlighting for a language you have not opened before.

### Is anything uploaded?

Not unless you ask for it. Documents and pasted images stay in your browser's local storage. Your text is sent somewhere only when you save it to a GitHub or GitLab repository, publish it as a Gist, or switch on automatic sync for a document you already saved to a repository.

Opening the editor does download code: the app from this site, and its text editor component from the jsDelivr network. Neither request contains your document.

### Do you track me?

Markbeam has no visitor analytics, sets no cookies and never receives what you write. The one measurement is page speed, taken with Vercel Speed Insights and only while the editor shows its own welcome text. A report contains the page path, the timings, your browser, operating system, device type, connection speed and country, and a device code that Vercel says changes every 24 hours.

### Can I use Markbeam on a phone?

Yes. On screens up to 768 pixels wide the two panes become tabs, so you switch between writing and reading instead of splitting a narrow screen.

Source: https://markbeam.app/about
