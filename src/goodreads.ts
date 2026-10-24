import { requestUrl } from "obsidian";

export interface GoodreadsBook {
	title: string;
	authors: string[];
	coverUrl: string;
	goodreadsUrl: string;
	totalPages: number;
}

const GOODREADS_URL_PATTERN = /goodreads\.com\/book\/show\/(\d+)/;

export function isGoodreadsUrl(url: string): boolean {
	return GOODREADS_URL_PATTERN.test(url);
}

export function parseGoodreadsId(url: string): string | null {
	const match = url.match(GOODREADS_URL_PATTERN);
	return match?.[1] ?? null;
}

/**
 * Fetch book metadata from a Goodreads URL by parsing the JSON-LD
 * structured data embedded in the page. This is more reliable than
 * scraping meta tags and returns all authors + page count.
 */
export async function fetchGoodreadsBook(
	url: string
): Promise<GoodreadsBook | null> {
	const response = await requestUrl({ url, method: "GET" });
	const html = response.text;

	const jsonLd = extractJsonLd(html);
	if (!jsonLd) return null;

	const title = jsonLd.name ?? "";
	if (!title) return null;

	const authors = extractAuthors(jsonLd);
	const coverUrl = jsonLd.image ?? "";
	const totalPages =
		typeof jsonLd.numberOfPages === "number"
			? jsonLd.numberOfPages
			: parseInt(jsonLd.numberOfPages ?? "", 10) || 0;

	return {
		title,
		authors,
		coverUrl,
		goodreadsUrl: url,
		totalPages,
	};
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function extractJsonLd(html: string): Record<string, any> | null {
	const pattern =
		/<script\s+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
	let match;
	while ((match = pattern.exec(html)) !== null) {
		try {
			const data = JSON.parse(match[1] ?? "");
			if (data["@type"] === "Book") return data;
		} catch {
			// skip malformed JSON-LD blocks
		}
	}
	return null;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function extractAuthors(jsonLd: Record<string, any>): string[] {
	const authorField = jsonLd.author;
	if (!authorField) return [];

	if (Array.isArray(authorField)) {
		return authorField
			.map((a) => (typeof a === "string" ? a : a?.name ?? ""))
			.filter(Boolean);
	}

	if (typeof authorField === "string") return [authorField];
	if (authorField.name) return [authorField.name];

	return [];
}
