import { App, TFile, normalizePath } from "obsidian";
import type { Highlight } from "./types";
import type { OCRHighlightsSettings } from "./settings";

export interface BookMetadata {
	title: string;
	authors: string[];
	coverUrl: string;
	goodreadsId: string;
	totalPages: number;
}

export async function createBookNote(
	app: App,
	settings: OCRHighlightsSettings,
	meta: BookMetadata
): Promise<TFile> {
	const filePath = normalizePath(
		`${settings.outputFolder}/${sanitizeFilename(meta.title)}.md`
	);

	const existingFile = app.vault.getAbstractFileByPath(filePath);
	if (existingFile instanceof TFile) {
		return existingFile;
	}

	const content = formatNewNote(meta, settings.source);
	await ensureFolder(app, settings.outputFolder);
	return app.vault.create(filePath, content);
}

export async function appendHighlight(
	app: App,
	file: TFile,
	highlight: Highlight
): Promise<void> {
	const existing = await app.vault.read(file);
	const section = formatHighlight(highlight, existing);
	await app.vault.append(file, "\n" + section);
}

export async function appendChapter(
	app: App,
	file: TFile,
	chapterName: string
): Promise<void> {
	await app.vault.append(file, `\n### ${chapterName}\n`);
}

function formatNewNote(meta: BookMetadata, source: string): string {
	const lines: string[] = [];
	const goodreadsUrl = meta.goodreadsId
		? `https://www.goodreads.com/book/show/${meta.goodreadsId}`
		: "";
	const authorsDisplay = meta.authors.join(", ");

	lines.push("---");
	lines.push('type: "[[Book]]"');
	lines.push("aliases:");
	lines.push(`  - "${meta.title}"`);
	lines.push(`  - "\\"${meta.title}\\" by ${authorsDisplay}"`);
	lines.push("tags:");
	lines.push("  - resource");
	lines.push("  - highlights");
	lines.push(`url: ${goodreadsUrl}`);
	lines.push("author:");
	for (const author of meta.authors) {
		lines.push(`  - "[[${author}]]"`);
	}
	lines.push(`source: ${source}`);
	if (meta.goodreadsId) {
		lines.push(`goodreads_id: "${meta.goodreadsId}"`);
	}
	if (meta.coverUrl) {
		lines.push(`cover: "${meta.coverUrl}"`);
	}
	if (meta.totalPages > 0) {
		lines.push(`total_pages: ${meta.totalPages}`);
	}
	lines.push("current_page: 0");
	lines.push("---");

	if (meta.coverUrl) {
		lines.push(`![cover](${meta.coverUrl})`);
		lines.push("");
	}

	return lines.join("\n");
}

function pageToRefStr(page: string): string {
	const n = parseInt(page, 10);
	if (Number.isInteger(n) && n > 0) {
		return String(n).padStart(4, "0");
	}
	return "0000";
}

function formatHighlight(
	hl: Highlight,
	existingContent: string
): string {
	const lines: string[] = [];

	const datePrefix = hl.datetime.split(" ")[0] ?? "";
	const pageRefStr = pageToRefStr(hl.page);
	const refIndex = countExistingPageRefs(existingContent, pageRefStr) + 1;
	const refId = `p${pageRefStr}-${String(refIndex).padStart(3, "0")}`;

	lines.push(`Added from page ${hl.page} on [[${datePrefix}|${hl.datetime}]]:`);
	lines.push("");

	const textLines = hl.text.split("\n");
	for (const line of textLines) {
		const trimmed = line.trim();
		lines.push(trimmed ? `> ${trimmed}` : ">");
	}

	lines.push(`^${refId}`);
	lines.push("");
	lines.push("---");

	return lines.join("\n");
}

function countExistingPageRefs(content: string, pageRefStr: string): number {
	const pattern = new RegExp(`\\^p${pageRefStr}-(\\d+)`, "g");
	let max = 0;
	let match;
	while ((match = pattern.exec(content)) !== null) {
		const num = parseInt(match[1] ?? "0", 10);
		if (num > max) max = num;
	}
	return max;
}

function sanitizeFilename(name: string): string {
	return name
		.replace(/[\\/:*?"<>|]/g, "")
		.replace(/\s+/g, " ")
		.trim();
}

async function ensureFolder(app: App, folderPath: string): Promise<void> {
	const normalized = normalizePath(folderPath);
	const existing = app.vault.getAbstractFileByPath(normalized);
	if (!existing) {
		await app.vault.createFolder(normalized);
	}
}
