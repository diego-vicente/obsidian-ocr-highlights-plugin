import { App, Modal, Notice, Setting } from "obsidian";
import { searchBooks, BookSearchResult } from "../book-search";
import {
	isGoodreadsUrl,
	fetchGoodreadsBook,
	parseGoodreadsId,
} from "../goodreads";
import type { BookMetadata } from "../writer";

export class AddBookModal extends Modal {
	private onSave: (result: BookMetadata) => void;

	private goodreadsInput: HTMLInputElement;
	private titleInput: HTMLInputElement;
	private authorsInput: HTMLInputElement;
	private coverUrlInput: HTMLInputElement;
	private totalPagesInput: HTMLInputElement;
	private searchInput: HTMLInputElement;
	private resultsEl: HTMLElement;
	private goodreadsId = "";

	constructor(app: App, onSave: (result: BookMetadata) => void) {
		super(app);
		this.onSave = onSave;
	}

	onOpen(): void {
		const { contentEl } = this;
		contentEl.empty();
		contentEl.addClass("ocr-add-book-modal");

		contentEl.createEl("h3", { text: "Add a physical book" });

		this.buildGoodreadsSection(contentEl);
		this.buildSearchSection(contentEl);
		this.buildManualSection(contentEl);
		this.buildActions(contentEl);
	}

	onClose(): void {
		this.contentEl.empty();
	}

	private buildGoodreadsSection(container: HTMLElement): void {
		const section = container.createDiv("ocr-goodreads-section");

		const row = section.createDiv("ocr-search-row");

		const input = row.createEl("input", {
			type: "text",
			placeholder: "Paste a Goodreads link...",
			cls: "ocr-search-input",
		});
		this.goodreadsInput = input;

		const fetchBtn = row.createEl("button", {
			text: "Fetch",
			cls: "mod-cta",
		});
		fetchBtn.addEventListener("click", () => this.fetchFromGoodreads());

		input.addEventListener("keydown", (e: KeyboardEvent) => {
			if (e.key === "Enter") {
				e.preventDefault();
				this.fetchFromGoodreads();
			}
		});
	}

	private buildSearchSection(container: HTMLElement): void {
		const section = container.createDiv("ocr-search-section");
		section.createEl("h4", { text: "Search OpenLibrary" });

		const row = section.createDiv("ocr-search-row");

		const input = row.createEl("input", {
			type: "text",
			placeholder: "Search by title or author...",
			cls: "ocr-search-input",
		});
		this.searchInput = input;

		const searchBtn = row.createEl("button", {
			text: "Search",
			cls: "mod-cta",
		});
		searchBtn.addEventListener("click", () => this.doSearch());

		input.addEventListener("keydown", (e: KeyboardEvent) => {
			if (e.key === "Enter") {
				e.preventDefault();
				this.doSearch();
			}
		});

		this.resultsEl = section.createDiv("ocr-search-results");
	}

	private buildManualSection(container: HTMLElement): void {
		const section = container.createDiv("ocr-manual-section");
		section.createEl("h4", { text: "Book details" });

		new Setting(section).setName("Title").addText((text) => {
			this.titleInput = text.inputEl;
			text.setPlaceholder("Book title");
		});

		new Setting(section)
			.setName("Authors")
			.setDesc("Separate multiple authors with commas.")
			.addText((text) => {
				this.authorsInput = text.inputEl;
				text.setPlaceholder("Author 1, Author 2, ...");
			});

		new Setting(section).setName("Cover URL").addText((text) => {
			this.coverUrlInput = text.inputEl;
			text.setPlaceholder("https://... (optional)");
		});

		new Setting(section).setName("Total pages").addText((text) => {
			this.totalPagesInput = text.inputEl;
			text.inputEl.type = "number";
			text.setPlaceholder("0");
		});
	}

	private buildActions(container: HTMLElement): void {
		const actions = container.createDiv("ocr-actions");

		const saveBtn = actions.createEl("button", {
			text: "Add book",
			cls: "mod-cta",
		});
		saveBtn.addEventListener("click", () => this.saveAndClose());
	}

	private async fetchFromGoodreads(): Promise<void> {
		const url = this.goodreadsInput.value.trim();
		if (!url) return;

		if (!isGoodreadsUrl(url)) {
			new Notice("Not a valid Goodreads book URL.");
			return;
		}

		new Notice("Fetching from Goodreads...");

		try {
			const book = await fetchGoodreadsBook(url);
			if (!book) {
				new Notice("Could not extract book info from that page.");
				return;
			}

			this.titleInput.value = book.title;
			this.authorsInput.value = book.authors.join(", ");
			this.coverUrlInput.value = book.coverUrl;
			this.totalPagesInput.value = book.totalPages
				? String(book.totalPages)
				: "";
			this.goodreadsId = parseGoodreadsId(url) ?? "";

			new Notice(`Loaded: ${book.title}`);
		} catch {
			new Notice("Failed to fetch Goodreads page. Check the URL.");
		}
	}

	private async doSearch(): Promise<void> {
		const query = this.searchInput.value.trim();
		if (!query) return;

		this.resultsEl.empty();
		this.resultsEl.setText("Searching...");

		try {
			const results = await searchBooks(query);
			this.resultsEl.empty();

			if (results.length === 0) {
				this.resultsEl.setText("No results found.");
				return;
			}

			for (const result of results) {
				this.renderSearchResult(result);
			}
		} catch {
			this.resultsEl.empty();
			this.resultsEl.setText("Search failed. Check your connection.");
		}
	}

	private renderSearchResult(result: BookSearchResult): void {
		const item = this.resultsEl.createDiv("ocr-search-result-item");

		if (result.coverUrl) {
			const img = item.createEl("img", { cls: "ocr-search-cover" });
			img.src = result.coverUrl;
			img.alt = result.title;
		}

		const info = item.createDiv("ocr-search-info");
		info.createEl("strong", { text: result.title });
		const meta = [result.author, result.year]
			.filter(Boolean)
			.join(" · ");
		info.createEl("span", { text: meta, cls: "ocr-search-meta" });

		const selectBtn = item.createEl("button", { text: "Select" });
		selectBtn.addEventListener("click", () => {
			this.titleInput.value = result.title;
			this.authorsInput.value = result.author;
			this.coverUrlInput.value = result.coverUrl;
			new Notice(`Selected: ${result.title}`);
		});
	}

	private saveAndClose(): void {
		const title = this.titleInput.value.trim();
		const authorsRaw = this.authorsInput.value.trim();
		const coverUrl = this.coverUrlInput.value.trim();
		const totalPages = parseInt(this.totalPagesInput.value, 10) || 0;

		if (!title) {
			new Notice("Title is required.");
			this.titleInput.focus();
			return;
		}

		const authors = authorsRaw
			? authorsRaw.split(",").map((a) => a.trim()).filter(Boolean)
			: [];

		this.onSave({
			title,
			authors,
			coverUrl,
			goodreadsId: this.goodreadsId,
			totalPages,
		});
		this.close();
	}
}
