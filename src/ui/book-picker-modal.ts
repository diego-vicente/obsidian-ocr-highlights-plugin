import { App, FuzzySuggestModal, TFile } from "obsidian";

export interface BookEntry {
	title: string;
	file: TFile;
}

/**
 * Fuzzy suggest modal that lists all book notes in the output folder
 * whose source matches the plugin's source label.
 */
export class BookPickerModal extends FuzzySuggestModal<BookEntry> {
	private books: BookEntry[];
	private onChoose: (book: BookEntry) => void;

	constructor(
		app: App,
		books: BookEntry[],
		onChoose: (book: BookEntry) => void
	) {
		super(app);
		this.books = books;
		this.onChoose = onChoose;
		this.setPlaceholder("Pick a book...");
	}

	getItems(): BookEntry[] {
		return this.books;
	}

	getItemText(item: BookEntry): string {
		return item.title;
	}

	onChooseItem(item: BookEntry): void {
		this.onChoose(item);
	}
}

/**
 * Scan the vault for book notes matching the plugin's source label.
 * Reads frontmatter to filter by type: Book and source.
 */
export function findPluginBooks(
	app: App,
	outputFolder: string,
	source: string
): BookEntry[] {
	const books: BookEntry[] = [];
	const files = app.vault.getMarkdownFiles();

	for (const file of files) {
		if (!file.path.startsWith(outputFolder)) continue;

		const cache = app.metadataCache.getFileCache(file);
		const fm = cache?.frontmatter;
		if (!fm) continue;

		const typeValue = fm.type as string | undefined;
		const sourceValue = fm.source as string | undefined;

		const isBook =
			typeValue === "[[Book]]" || typeValue === "Book";
		const matchesSource = sourceValue === source;

		if (isBook && matchesSource) {
			const title =
				(fm.aliases as string[])?.[0] ?? file.basename;
			books.push({ title, file });
		}
	}

	books.sort((a, b) => a.title.localeCompare(b.title));
	return books;
}
