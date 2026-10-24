import { App, Modal, Notice, Setting } from "obsidian";
import type { BookEntry } from "./book-picker-modal";

export class ConfirmHighlightModal extends Modal {
	private book: BookEntry;
	private capturedText: string;
	private onConfirm: (page: string) => void;
	private pageInput: HTMLInputElement;

	constructor(
		app: App,
		book: BookEntry,
		capturedText: string,
		onConfirm: (page: string) => void
	) {
		super(app);
		this.book = book;
		this.capturedText = capturedText;
		this.onConfirm = onConfirm;
	}

	onOpen(): void {
		const { contentEl } = this;
		contentEl.empty();
		contentEl.addClass("ocr-highlights-modal");

		contentEl.createEl("h3", { text: this.book.title });

		const preview = contentEl.createDiv("ocr-text-display");
		preview.setText(this.capturedText);

		new Setting(contentEl)
			.setName("Page")
			.addText((text) => {
				this.pageInput = text.inputEl;
				text.inputEl.type = "text";
				text.setPlaceholder("Page number");
			});

		const actions = contentEl.createDiv("ocr-actions");

		const saveBtn = actions.createEl("button", {
			text: "Save highlight",
			cls: "mod-cta",
		});
		saveBtn.addEventListener("click", () => {
			const page = this.pageInput.value.trim();
			if (!page) {
				new Notice("Enter a page number.");
				this.pageInput.focus();
				return;
			}
			this.onConfirm(page);
			this.close();
		});
	}

	onClose(): void {
		this.contentEl.empty();
	}
}
