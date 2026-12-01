# OCR Highlights

Capture highlights from **physical books** into [Obsidian](https://obsidian.md) by taking a photo of the page on your iPhone.

Status: in use in the author's vault. Not published in the Obsidian community plugin list.

## What it does

The plugin does not run OCR itself. It starts an iOS Shortcut that takes a photo and lets you copy text from it with iOS Live Text. When the Shortcut returns to Obsidian, the plugin reads the text from the clipboard, asks for the page number, and appends the highlight to the book's note.

- **Add physical book**: creates a book note from a Goodreads link, an OpenLibrary search, or details typed by hand.
- **Add chapter to book**: appends a `### Chapter` heading to a book note. Highlights saved later fall under it.
- **Capture highlight from photo** (mobile only): picks a book, runs the Shortcut, and opens the confirm dialog when you return.
- **Paste highlight from clipboard**: the same flow without the Shortcut, for desktop or text you already copied.

If the active note is one of the plugin's books, the commands use it and skip the book picker. The picker lists notes in the output folder whose frontmatter has `type: "[[Book]]"` and a `source` equal to the source label.

Each highlight is written as a blockquote with the page and the date, and a block ID based on the page:

```markdown
Added from page 42 on [[2026-03-25|2026-03-25 16:30]]:

> The highlighted text goes here.
^p0042-001

---
```

New book notes carry `type`, `aliases`, `tags` (`resource`, `highlights`), `author` links, `source`, `cover`, `total_pages` and `current_page: 0`. Books added from Goodreads also get `url` and `goodreads_id`. The format matches the notes written by the KOReader Highlights plugin.

## Installation

Build from source:

```bash
npm ci && npm run build
```

Copy `main.js`, `manifest.json` and `styles.css` to `<vault>/.obsidian/plugins/ocr-highlights/`, then reload Obsidian and enable **OCR Highlights** in **Settings → Community plugins**.

## Settings

| Setting | Default | Description |
|---|---|---|
| Shortcut name | `BookOCR` | Name of the iOS Shortcut to run. |
| Output folder | `Reference/Books` | Vault folder for book notes. |
| Source label | `OCR` | Value of the `source` frontmatter field. The book picker only lists notes with this value. |

## iOS Shortcut

Create a Shortcut in the Shortcuts app with the name from the settings (`BookOCR` by default) and three actions:

1. **Take Photo**
2. **Quick Look**: shows the photo with Live Text. Long-press to select the passage, then tap **Copy**.
3. **Open URL**: `obsidian://ocr-highlights-result`

The plugin starts the Shortcut through `shortcuts://x-callback-url/run-shortcut` with `obsidian://ocr-highlights-result` as the success callback. That URL reads the clipboard and opens the confirm dialog. The text travels through the clipboard because a full page is too long for a URL parameter.

### Usage

1. Open the book's note in Obsidian, or be ready to pick it from the list.
2. Run **Capture highlight from photo**.
3. Photograph the page, select the passage with Live Text and copy it.
4. Back in Obsidian, check the text, enter the page number and tap **Save highlight**.

## Development

```bash
npm ci
npm run dev    # watch build
npm run build  # type-check and production build
npm run lint
```

Source lives in `src/`. `CLAUDE.md` describes the design, the note format and planned work, and `AGENTS.md` the general Obsidian plugin conventions.

## License

0BSD. See [LICENSE](LICENSE).
