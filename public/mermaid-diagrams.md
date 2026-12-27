# Mermaid diagrams in Markdown, rendered as you type

By [Sharjeel Faiq](https://github.com/sharjeelfaiq). Published 31 August 2026, updated 27 December 2026.

To draw a Mermaid diagram in Markdown, write it inside a code fence with the language `mermaid`. Markbeam draws it beside your text when you pause typing, and includes it when you export, print or present the document.

## What is Mermaid?

[Mermaid](https://mermaid.js.org/) is an open source tool that draws diagrams and charts from text. You describe the boxes and arrows in a few lines, and Mermaid works out the layout. GitHub draws Mermaid code blocks too, so the same file works in both places.

## How do I render Mermaid diagrams in Markdown?

Start a line with three backticks and the word `mermaid`, write the diagram, then close it with three more backticks:

````markdown
```mermaid
graph LR
  A[Write] --> B{Markbeam}
  B --> C[Preview]
  B --> D[PDF]
```
````

The drawing appears in the right-hand pane. Markbeam uses Mermaid 11, so flowcharts, sequence, class, state and entity-relationship diagrams, Gantt charts and pie charts all work.

## What happens while a diagram is unfinished

Markbeam waits until you have stopped typing for about a sixth of a second before it draws, so it does not report an error on every key. If the syntax is still wrong after that pause, an error message with the line number takes the diagram's place until you fix it.

## How do I change the Mermaid theme in Markdown?

Add a short settings block at the top of the diagram and name one of Mermaid's themes. Without it, Markbeam uses Mermaid's dark theme when the editor is dark and its default theme when the editor is light.

````markdown
```mermaid
---
config:
  theme: forest
---
graph LR
  A[Write] --> B[Preview]
```
````

## How do I export Markdown with Mermaid diagrams to PDF?

Click *Export* and choose *PDF*. The drawn diagrams are part of the file, and nothing extra is needed. The other exports contain them too, except the Markdown file, which keeps the code you wrote.

- **PDF** — diagrams are drawn as images first, so a wide one is not clipped at the right edge, and the export forces light colours whatever theme you are using. See [Markdown to PDF](https://markbeam.app/markdown-to-pdf).
- **Print** — `Ctrl`+`P` re-renders diagrams in light colours before the print dialog opens, so they are legible on paper.
- **HTML and Word** — the rendered diagram travels with the document rather than the fence text.
- **Slides** — a diagram on a slide is exported at slide size; see [presentation mode](https://markbeam.app/markdown-slides).

## What needs a connection

The first diagram of each type needs an internet connection, because the browser downloads only the parts of Mermaid that a diagram uses. After that, diagrams of that type also work offline.

Your diagram is drawn in the browser and stored there with the rest of the document, as described on [the about page](https://markbeam.app/about). If you only want to read a file that already has diagrams in it, use the [viewer](https://markbeam.app/markdown-viewer).

Source: https://markbeam.app/mermaid-diagrams
