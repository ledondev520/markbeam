# How closely Markbeam follows CommonMark and GFM

By [Sharjeel Faiq](https://github.com/sharjeelfaiq). Published 27 December 2026.

Markbeam gives the expected result for 619 of the 652 examples in the CommonMark specification and 628 of the 672 in the GitHub-Flavored Markdown specification. Tables, task lists and strikethrough pass every example. Links and images cause 22 of the 33 CommonMark failures.

## What was tested?

Both specifications contain examples: a piece of Markdown and the HTML it should become. A script ran each one through the code that draws Markbeam's preview on 27 December 2026, in Chrome 159. It used the [CommonMark 0.31.2](https://spec.commonmark.org/0.31.2/) examples in CommonMark mode and the [GFM 0.29](https://github.github.com/gfm/) examples in the default mode.

## CommonMark results

The examples that failed are in eight sections:

CommonMark 0.31.2, 619 of 652 passed

| Section | Passed | Examples |
| --- | --- | --- |
| Tabs | 9 | 11 |
| Entity and numeric character references | 15 | 17 |
| Fenced code blocks | 25 | 29 |
| HTML blocks | 43 | 44 |
| Block quotes | 24 | 25 |
| Lists | 25 | 26 |
| Links | 75 | 90 |
| Images | 15 | 22 |
| The other 18 sections | 388 | 388 |

## GitHub-Flavored Markdown results

GFM adds tables, task lists, strikethrough and automatic links to CommonMark. Its specification is from 2019 and builds on an older version of CommonMark.

GFM 0.29, 628 of 672 passed

| Section | Passed | Examples |
| --- | --- | --- |
| Tabs | 9 | 11 |
| Fenced code blocks | 25 | 29 |
| HTML blocks | 42 | 43 |
| Block quotes | 24 | 25 |
| Lists | 25 | 26 |
| Entity and numeric character references | 15 | 17 |
| Emphasis and strong emphasis | 122 | 131 |
| Links | 74 | 87 |
| Images | 15 | 22 |
| Autolinks | 15 | 19 |
| The other 21 sections | 262 | 262 |

## Why do some examples fail?

These are the main causes. The full results below list every case.

- **Brackets inside a link:** a link whose text contains another link, a pair of brackets or an HTML tag can end in the wrong place. This is most of the link failures.
- **Image descriptions:** formatting symbols stay in the description, so `![a *b*](c.png)` is described as "a *b*".
- **Empty code blocks:** they get one blank line.
- **Letters such as ö in addresses:** they stay as they are instead of being written as `%C3%B6`. Browsers open the same address either way.
- **Bold inside bold:** nine GFM examples expect it to be merged. The newer CommonMark version keeps both, and so does Markbeam.
- **Automatic links:** four GFM examples come from the part shared with CommonMark, where a plain address is not a link. Markbeam makes it one, as the GFM extension asks.
- **Unclosed `<style>` tags:** the specifications let one hide the text after it. Markbeam shows the tag as text, so nothing you wrote disappears.

## How the results were compared

Markbeam removes unsafe HTML before showing a document, so the expected HTML went through the same filter first. That changed 27 CommonMark and 26 GFM examples. The comparison ignores the ids Markbeam adds to headings, its labels on task list boxes, and spaces that a browser does not show.

You can repeat the test with [the script](https://github.com/sharjeelfaiq/markbeam/blob/main/scripts/spec-results.mjs). [The full results](https://github.com/sharjeelfaiq/markbeam/blob/main/docs/spec-results.json) list every failed example with the expected and the actual HTML.

Source: https://markbeam.app/markdown-support
