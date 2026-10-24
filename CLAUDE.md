# OCR Highlights — Project Context

See `AGENTS.md` for generic Obsidian plugin conventions (build, lint, manifest rules, etc.). This document covers what is specific to this plugin.

## What this plugin does

Obsidian plugin for capturing highlights from **physical books** using your phone's camera. It bridges the gap between paper reading and digital note-taking by leveraging iOS Live Text for OCR, then storing highlights in the same format used by the KOReader Highlights plugin (`obsidian-koreader-highlights-plugin`).

The plugin is designed to work on **iOS mobile** (primary target) and desktop (clipboard fallback).

## iOS Shortcut integration

The plugin does **not** run OCR itself. Obsidian mobile runs in a WKWebView where Tesseract.js/WASM is impractical (slow, memory-heavy — the `obsidian-text-extractor` plugin explicitly disabled it on mobile). Instead, it delegates to an iOS Shortcut called **BookOCR** (configurable name in settings).

### The Shortcut (user-created, 3 actions)

1. **Take Photo** — opens the camera
2. **Quick Look** — displays the photo with Live Text active; user long-presses to select text, taps Copy
3. **Open URL** → `obsidian://ocr-highlights-result` — returns to Obsidian

### The roundtrip flow

1. Plugin calls `window.open('shortcuts://x-callback-url/run-shortcut?name=BookOCR&x-success=...')` — proven working by the MacStories Shortcut Launcher plugin
2. iOS leaves Obsidian, opens Shortcuts app, runs the shortcut
3. User interacts with Live Text on the photo, copies selected text
4. Shortcut opens the callback URL, iOS returns to Obsidian
5. Plugin's registered protocol handler (`obsidian://ocr-highlights-result`) fires
6. Plugin reads clipboard via `navigator.clipboard.readText()` — this is how the OCR text gets back (URL parameters would hit length limits for full-page text)
7. Confirm modal opens with the captured text

**Why clipboard instead of URL parameters:** A dense book page is 2,000–4,000 characters. URL-encoded, that's 3,000–8,000+. While iOS handles long URL schemes in practice (tested up to 365K chars), it's undocumented territory. Clipboard is reliable and sidesteps the issue entirely.

## Commands

| ID | Name | Platform | Description |
|---|---|---|---|
| `add-book` | Add physical book | All | Create a book note via Goodreads link, OpenLibrary search, or manual entry |
| `add-chapter` | Add chapter to book | All | Pick a book, enter chapter name, appends `### Chapter` heading |
| `capture-highlight` | Capture highlight from photo | Mobile only | Pick book → trigger Shortcut → return with text → confirm with page → save |
| `paste-highlight` | Paste highlight from clipboard | All | Same as capture but reads clipboard directly, no Shortcut trigger |

The protocol handler `ocr-highlights-result` calls `pickBookThenPaste()` — same as the paste command.

## Book management

Books are filtered by frontmatter: `type: "[[Book]]"` AND `source` matching the plugin's configured source label (default: `OCR`). The book picker (`FuzzySuggestModal`) scans all markdown files in the output folder.

### Goodreads integration

The "Add physical book" modal accepts a Goodreads URL (e.g., `https://www.goodreads.com/book/show/123213870-hijos-del-brexit`). It fetches the HTML page and parses **JSON-LD structured data** (`@type: "Book"`) to extract:

- Title (`name`)
- All authors (`author` array of `Person` objects)
- Cover image (`image`)
- Page count (`numberOfPages`)
- Goodreads ID (from URL, stored as `goodreads_id` in frontmatter)

JSON-LD was chosen over OpenGraph meta tags because it reliably returns **all authors** (og:title only shows the first) and includes the page count.

### OpenLibrary fallback

A text search against `openlibrary.org/search.json` is also available. Returns first author only (API limitation). No API key needed.

## Note format

The generated notes are designed to be compatible with existing `Reference/Books/` notes produced by the KOReader Highlights plugin. Key differences from KOReader format:

### Frontmatter

```yaml
---
type: "[[Book]]"
aliases:
  - "Title"
  - "\"Title\" by Author1, Author2"
tags:
  - resource
  - highlights
url: https://www.goodreads.com/book/show/123456
author:
  - "[[Author1]]"
  - "[[Author2]]"
source: OCR
goodreads_id: "123456"
cover: "https://..."
total_pages: 320
current_page: 0
---
```

Fields specific to this plugin (not in KOReader notes):
- `goodreads_id` — for future Goodreads sync
- `total_pages` — from Goodreads, informational
- `current_page` — user-editable reading progress tracker

### Highlights

```markdown
Added from page 42 on [[2026-03-25|2026-03-25 16:30]]:

> The highlighted text goes here as a blockquote.
^p0042-001

---
```

Key differences from KOReader highlight format:
- **"Added from page X on"** instead of "Added on" — includes the page number
- **Page-based reference IDs** (`^p0042-001`) instead of date-based (`^2026-03-25-000001`). Format: `p` + zero-padded page (4 digits) + `-` + index (3 digits). Multiple highlights on the same page increment the index.
- **No chapter in each highlight** — chapters are added as separate `### Chapter Name` headings via the "Add chapter" command. Highlights appear under whatever chapter heading precedes them in the file.

### Chapters

Added via the "Add chapter to book" command. Simply appends:

```markdown
### Chapter Name
```

The user is expected to add chapters as they progress through the book, with highlights falling under the most recent chapter heading.

## Architecture

```
src/
  main.ts              — Plugin lifecycle, 4 commands, protocol handler, pendingBook state
  settings.ts          — Settings interface (shortcutName, outputFolder, source)
  types.ts             — Highlight interface (text, page, datetime)
  shortcut.ts          — window.open() Shortcut trigger + clipboard reader
  writer.ts            — BookMetadata type, createBookNote, appendHighlight, appendChapter
  goodreads.ts         — Goodreads URL parser, JSON-LD fetcher
  book-search.ts       — OpenLibrary search API
  ui/
    add-book-modal.ts       — Modal with Goodreads paste, OpenLibrary search, manual fields
    add-chapter-modal.ts    — Simple modal: pick book, enter chapter name
    book-picker-modal.ts    — FuzzySuggestModal filtering by type+source, findPluginBooks()
    confirm-highlight-modal.ts — Shows captured text, page number input, save button
```

## Settings

| Key | Default | Description |
|---|---|---|
| `shortcutName` | `"BookOCR"` | Name of the iOS Shortcut to trigger |
| `outputFolder` | `"Reference/Books"` | Vault folder for book notes |
| `source` | `"OCR"` | Frontmatter source label; also used to filter books in the picker |

## Deployment

The plugin is installed in the Digital Garden vault at:
```
~/Projects/Personal/Digital Garden/.obsidian/plugins/ocr-highlights/
```

After building (`npm run build`), copy the three artifacts:
```bash
cp main.js manifest.json styles.css \
  "~/Projects/Personal/Digital Garden/.obsidian/plugins/ocr-highlights/"
```

Then reload Obsidian.

## Planned / Future work

- **Goodreads sync** — the `goodreads_id` is stored in frontmatter in preparation for this. The KOReader plugin has a full OAuth implementation (`startGoodreadsAuth`, `completeGoodreadsAuth`, `syncToGoodreads`) that syncs reading progress and shelves. This plugin could reuse that pattern. The OAuth consumer key/secret are the same ones used by the KOReader plugin (Goodreads app credentials).
- **Auto-update `current_page`** — when saving a highlight, update the `current_page` frontmatter field to match the highlight's page number (if higher than the current value).
- **Highlight from camera roll** — instead of taking a new photo, allow picking an existing image from the camera roll. The Shortcut would use "Select Photos" instead of "Take Photo".
