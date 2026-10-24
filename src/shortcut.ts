import { Platform } from "obsidian";

const SHORTCUTS_URL_SCHEME = "shortcuts://x-callback-url/run-shortcut";
const OBSIDIAN_CALLBACK = "obsidian://ocr-highlights-result";

/**
 * Trigger the iOS Shortcut. The Shortcut should:
 * 1. Take a photo
 * 2. Extract text from image (Vision OCR)
 * 3. Copy the result to clipboard
 * 4. Open the callback URL to return to Obsidian
 *
 * We use clipboard transfer because URL parameters have practical
 * length limits for full-page OCR text.
 */
export function triggerShortcut(shortcutName: string): void {
	if (!Platform.isMobileApp) {
		throw new Error("Shortcut trigger is only available on mobile.");
	}

	const callbackUrl = encodeURIComponent(OBSIDIAN_CALLBACK);
	const url =
		`${SHORTCUTS_URL_SCHEME}` +
		`?name=${encodeURIComponent(shortcutName)}` +
		`&x-success=${callbackUrl}` +
		`&x-source=Obsidian`;

	window.open(url);
}

export async function readClipboard(): Promise<string> {
	return navigator.clipboard.readText();
}
