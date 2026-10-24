import { App, Modal, Notice, Setting } from "obsidian";
import type { BookEntry } from "./book-picker-modal";

export class AddChapterModal extends Modal {
	private book: BookEntry;
	private onConfirm: (chapterName: string) => void;
	private chapterInput: HTMLInputElement;

	constructor(
		app: App,
		book: BookEntry,
		onConfirm: (chapterName: string) => void
	) {
		super(app);
		this.book = book;
		this.onConfirm = onConfirm;
	}

	onOpen(): void {
		const { contentEl } = this;
		contentEl.empty();
		contentEl.addClass("ocr-highlights-modal");

		contentEl.createEl("h3", { text: this.book.title });

		new Setting(contentEl)
			.setName("Chapter name")
			.addText((text) => {
				this.chapterInput = text.inputEl;
				text.setPlaceholder("Enter chapter name");
			});

		const actions = contentEl.createDiv("ocr-actions");

		const saveBtn = actions.createEl("button", {
			text: "Add chapter",
			cls: "mod-cta",
		});
		saveBtn.addEventListener("click", () => {
			const name = this.chapterInput.value.trim();
			if (!name) {
				new Notice("Enter a chapter name.");
				this.chapterInput.focus();
				return;
			}
			this.onConfirm(name);
			this.close();
		});
	}

	onClose(): void {
		this.contentEl.empty();
	}
}
