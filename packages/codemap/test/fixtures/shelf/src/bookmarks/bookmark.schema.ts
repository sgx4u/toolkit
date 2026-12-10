/** A saved link with its title and Tags. */
export interface Bookmark {
    id: string;
    accountId: string;
    url: string;
    title: string;
    tags: string[];
    createdAt: string;
}

export interface CreateBookmarkBody {
    url: string;
    title?: string;
    tags?: string[];
}

export type UpdateBookmarkBody = Partial<Pick<Bookmark, "title" | "tags">>;

export interface ListBookmarksQuery {
    tag?: string;
    cursor?: string;
    limit?: number;
}

/** One page of results and the cursor for the next one. */
export interface Page<Item> {
    items: Item[];
    nextCursor: string | null;
}

export const MAX_TAGS = 20;

/** Lowercases Tags, trims them and drops duplicates. */
export function normaliseTags(tags: readonly string[]): string[] {
    const cleaned = tags
        .map((tag) => tag.trim().toLowerCase())
        .filter((tag) => tag !== "");
    return [...new Set(cleaned)].slice(0, MAX_TAGS);
}
