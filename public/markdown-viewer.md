# Markdown viewer: open a `.md` file and read it

By [Sharjeel Faiq](https://github.com/sharjeelfaiq). Published 31 August 2026, updated 27 December 2026.

To read a `.md` file, drag it onto the Markbeam window. It opens formatted, with headings, tables, task lists and diagrams in place of the markup. You need no account and install nothing, and the file stays on your device.

## How do I open a .md file in a browser?

Open [the editor](https://markbeam.app/) in your browser and drag the `.md` file onto the window. The formatted document appears on the right at once. The file picker and pasting work too:

1. **Drag the file onto the window.** Drop it anywhere on the page.
2. Or press `Ctrl`+`K` and choose *Open a Markdown file…*, which opens the ordinary file picker.
3. Or paste the text straight into the left pane. Anything you paste renders as you paste it.

To hide the editor and read the document across the whole window, press `Ctrl`+`3`.

## What is a .md file?

A `.md` file is a plain text file written in Markdown. [Markdown](https://daringfireball.net/projects/markdown/) is a way of formatting plain text with simple symbols, such as `#` for a heading and `**` around bold words. Any text editor can open the file, and a viewer shows it formatted.

## What it renders

Markbeam renders GitHub-Flavored Markdown, Mermaid diagrams, LaTeX maths, callouts and code with syntax highlighting. In full:

- [GitHub-Flavored Markdown](https://github.github.com/gfm/) is GitHub's version of Markdown, which adds tables, task lists, strikethrough and automatic links. Markbeam also supports footnotes, and has a stricter [CommonMark](https://commonmark.org/) mode.
- Fenced code with syntax highlighting, and `` ```mermaid `` fences as [rendered diagrams](https://markbeam.app/mermaid-diagrams).
- LaTeX maths through [KaTeX](https://katex.org/), `> [!NOTE]` callouts, `==highlight==`, definition lists, and `[TOC]` for a contents list built from the headings.
- The [test results](https://markbeam.app/markdown-support) show how closely the preview follows both specifications.
- Images embedded in the file, including base64 data URLs.

## How do I view a Markdown file offline?

Visit Markbeam once while you are online. After that the editor opens without a connection, and you can open `.md` files from your device as usual. Parts you have never used, such as a new type of diagram, need one online run first.

## Are my files uploaded to a server?

No. The file stays in your browser. Code already running in the page reads and formats it, and the text is kept in that browser's local storage so it is there when you come back. Opening a file does not send its contents anywhere, and you can check that in the browser's network panel.

Two limits follow from that. Clearing the site data for this domain deletes your documents. A document can hold at most 1 MiB, which matters mainly if you paste large images into it.

## Reading a long document

Use the outline to jump between headings, search to find a word, and synced scrolling to keep the source beside the text you are reading.

- **Outline** — `Ctrl`+`K` → *Document outline* lists every heading and jumps to it.
- **Find** — `Ctrl`+`F` inside the document, `Ctrl`+`Shift`+`F` across every document you have open.
- **Sync scroll** — the two panes follow each other, so the source stays beside whatever you are reading.

Shortcuts for reading. On a Mac, use Cmd in place of Ctrl.

| To do this | Press |
| --- | --- |
| Hide the editor and read | `Ctrl`+`3` |
| Show source and preview | `Ctrl`+`2` |
| Show only the source | `Ctrl`+`1` |
| Find in this document | `Ctrl`+`F` |
| Search every document | `Ctrl`+`Shift`+`F` |
| Open the command palette | `Ctrl`+`K` |

## Taking it further

An open document can be exported, presented or saved to a repository without converting it first.

You can [export it as a PDF](https://markbeam.app/markdown-to-pdf), present it as [slides](https://markbeam.app/markdown-slides), copy it as HTML with its table styling intact, or save it to a GitHub or GitLab repository you connect yourself. Everything is in the command palette on `Ctrl`+`K`.

Source: https://markbeam.app/markdown-viewer
