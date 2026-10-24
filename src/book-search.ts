import { requestUrl } from "obsidian";

const OPENLIBRARY_SEARCH = "https://openlibrary.org/search.json";
const OPENLIBRARY_COVERS = "https://covers.openlibrary.org/b/olid";

export interface BookSearchResult {
	title: string;
	author: string;
	coverUrl: string;
	year: string;
	openlibraryKey: string;
}

export async function searchBooks(
	query: string
): Promise<BookSearchResult[]> {
	const url = `${OPENLIBRARY_SEARCH}?q=${encodeURIComponent(query)}&limit=10&fields=title,author_name,first_publish_year,cover_edition_key,key`;

	const response = await requestUrl({ url, method: "GET" });
	const data = response.json;

	if (!data.docs || !Array.isArray(data.docs)) {
		return [];
	}

	return data.docs.map((doc: Record<string, unknown>) => {
		const authors = doc.author_name as string[] | undefined;
		const coverEdition = doc.cover_edition_key as string | undefined;
		const coverUrl = coverEdition
			? `${OPENLIBRARY_COVERS}/${coverEdition}-M.jpg`
			: "";

		return {
			title: (doc.title as string) ?? "Unknown",
			author: authors?.[0] ?? "Unknown",
			coverUrl,
			year: String(doc.first_publish_year ?? ""),
			openlibraryKey: (doc.key as string) ?? "",
		};
	});
}
