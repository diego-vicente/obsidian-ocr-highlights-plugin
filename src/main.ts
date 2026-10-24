import { Notice, Platform, Plugin } from "obsidian";
import {
	DEFAULT_SETTINGS,
	OCRHighlightsSettings,
	OCRHighlightsSettingTab,
} from "./settings";
import { triggerShortcut, readClipboard } from "./shortcut";
import { AddBookModal } from "./ui/add-book-modal";
import { BookPickerModal, findPluginBooks } from "./ui/book-picker-modal";
import { ConfirmHighlightModal } from "./ui/confirm-highlight-modal";
import { AddChapterModal } from "./ui/add-chapter-modal";
import { createBookNote, appendHighlight, appendChapter } from "./writer";
import type { BookEntry } from "./ui/book-picker-modal";

const PROTOCOL_ACTION = "ocr-highlights-result";

export default class OCRHighlightsPlugin extends Plugin {
	settings: OCRHighlightsSettings;

	async onload(): Promise<void> {
		await this.loadSettings();

		this.addSettingTab(new OCRHighlightsSettingTab(this.app, this));

		this.addCommand({
			id: "add-book",
			name: "Add physical book",
			callback: () => this.addBook(),
		});

		this.addCommand({
			id: "add-chapter",
			name: "Add chapter to book",
			callback: () => this.addChapter(),
		});

		this.addCommand({
			id: "capture-highlight",
			name: "Capture highlight from photo",
			callback: () => this.startCaptureFlow(),
		});

		this.addCommand({
			id: "paste-highlight",
			name: "Paste highlight from clipboard",
			callback: () => this.pickBookThenPaste(),
		});

		this.registerObsidianProtocolHandler(
			PROTOCOL_ACTION,
			async () => {
				await this.pickBookThenPaste();
			}
		);
	}

	async loadSettings(): Promise<void> {
		this.settings = Object.assign(
			{},
			DEFAULT_SETTINGS,
			(await this.loadData()) as Partial<OCRHighlightsSettings>
		);
	}

	async saveSettings(): Promise<void> {
		await this.saveData(this.settings);
	}

	private addBook(): void {
		new AddBookModal(this.app, async (result) => {
			const file = await createBookNote(
				this.app,
				this.settings,
				result
			);
			new Notice(`Book added: ${file.path}`);
		}).open();
	}

	private addChapter(): void {
		const books = this.getPluginBooks();
		if (!books) return;

		const onBook = (book: BookEntry) => {
			new AddChapterModal(this.app, book, async (chapterName) => {
				await appendChapter(this.app, book.file, chapterName);
				new Notice(`Chapter "${chapterName}" added to ${book.title}`);
			}).open();
		};

		const activeBook = this.findActiveBook(books);
		if (activeBook) {
			onBook(activeBook);
		} else {
			new BookPickerModal(this.app, books, onBook).open();
		}
	}

	private pendingBook: BookEntry | null = null;

	private startCaptureFlow(): void {
		if (!Platform.isMobileApp) {
			new Notice(
				"This command triggers an iOS Shortcut. " +
				"Use \"Paste highlight from clipboard\" on desktop."
			);
			return;
		}

		const books = this.getPluginBooks();
		if (!books) return;

		const onBook = (book: BookEntry) => {
			this.pendingBook = book;
			triggerShortcut(this.settings.shortcutName);
		};

		const activeBook = this.findActiveBook(books);
		if (activeBook) {
			onBook(activeBook);
		} else {
			new BookPickerModal(this.app, books, onBook).open();
		}
	}

	private async pickBookThenPaste(): Promise<void> {
		let text: string;
		try {
			text = await readClipboard();
		} catch {
			new Notice("Could not read clipboard. Check permissions.");
			return;
		}

		if (!text || !text.trim()) {
			new Notice("Clipboard is empty. Run the OCR shortcut first.");
			return;
		}

		const capturedText = text.trim();

		if (this.pendingBook) {
			this.confirmHighlight(this.pendingBook, capturedText);
			this.pendingBook = null;
			return;
		}

		const books = this.getPluginBooks();
		if (!books) return;

		const activeBook = this.findActiveBook(books);
		if (activeBook) {
			this.confirmHighlight(activeBook, capturedText);
			return;
		}

		new BookPickerModal(this.app, books, (book) => {
			this.confirmHighlight(book, capturedText);
		}).open();
	}

	private confirmHighlight(book: BookEntry, capturedText: string): void {
		new ConfirmHighlightModal(
			this.app,
			book,
			capturedText,
			async (page: string) => {
				const now = new Date();
				await appendHighlight(this.app, book.file, {
					text: capturedText,
					page,
					datetime: formatDatetime(now),
				});
				new Notice(`Highlight saved to ${book.title} (p. ${page})`);
			}
		).open();
	}

	private findActiveBook(books: BookEntry[]): BookEntry | null {
		const activeFile = this.app.workspace.getActiveFile();
		if (!activeFile) return null;
		return books.find((b) => b.file.path === activeFile.path) ?? null;
	}

	private getPluginBooks(): BookEntry[] | null {
		const books = findPluginBooks(
			this.app,
			this.settings.outputFolder,
			this.settings.source
		);

		if (books.length === 0) {
			new Notice("No books found. Add a book first.");
			return null;
		}

		return books;
	}
}

function formatDatetime(date: Date): string {
	const pad = (n: number) => String(n).padStart(2, "0");
	return (
		`${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
		`${pad(date.getHours())}:${pad(date.getMinutes())}`
	);
}
