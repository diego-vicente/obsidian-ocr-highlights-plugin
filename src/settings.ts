import { App, PluginSettingTab, Setting } from "obsidian";
import type OCRHighlightsPlugin from "./main";

export interface OCRHighlightsSettings {
	shortcutName: string;
	outputFolder: string;
	source: string;
}

export const DEFAULT_SETTINGS: OCRHighlightsSettings = {
	shortcutName: "BookOCR",
	outputFolder: "Reference/Books",
	source: "OCR",
};

export class OCRHighlightsSettingTab extends PluginSettingTab {
	plugin: OCRHighlightsPlugin;

	constructor(app: App, plugin: OCRHighlightsPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		new Setting(containerEl)
			.setName("Shortcut name")
			.setDesc(
				"Name of the iOS Shortcut that takes a photo and returns OCR text."
			)
			.addText((text) =>
				text
					.setPlaceholder("BookOCR")
					.setValue(this.plugin.settings.shortcutName)
					.onChange(async (value) => {
						this.plugin.settings.shortcutName = value;
						await this.plugin.saveSettings();
					})
			);

		new Setting(containerEl)
			.setName("Output folder")
			.setDesc("Vault folder where book highlight notes will be created.")
			.addText((text) =>
				text
					.setPlaceholder("Reference/Books")
					.setValue(this.plugin.settings.outputFolder)
					.onChange(async (value) => {
						this.plugin.settings.outputFolder = value;
						await this.plugin.saveSettings();
					})
			);

		new Setting(containerEl)
			.setName("Source label")
			.setDesc("Value for the 'source' field in generated notes.")
			.addText((text) =>
				text
					.setPlaceholder("OCR")
					.setValue(this.plugin.settings.source)
					.onChange(async (value) => {
						this.plugin.settings.source = value;
						await this.plugin.saveSettings();
					})
			);
	}
}
