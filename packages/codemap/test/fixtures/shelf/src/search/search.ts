import type { Bookmark } from "../bookmarks/bookmark.schema";

/** How a search matches words. */
export enum SearchMode {
    AllWords = "all",
    AnyWord = "any",
}

/** Splits a query into lowercase words. */
export const toWords = function (query: string): string[] {
    return query
        .toLowerCase()
        .split(/\s+/)
        .filter((word) => word !== "");
};

/** Whether a Bookmark's title holds the words, in the given mode. */
export const matchesWords = (
    bookmark: Bookmark,
    words: readonly string[],
    mode: SearchMode = SearchMode.AllWords,
): boolean => {
    const title = bookmark.title.toLowerCase();
    return mode === SearchMode.AllWords
        ? words.every((word) => title.includes(word))
        : words.some((word) => title.includes(word));
};

/** Orders items by a score, highest first. */
export function rankBy<Item extends Bookmark, Score = number>(
    items: readonly Item[],
    score: (item: Item) => number,
): Item[] {
    return [...items].sort((left, right) => score(right) - score(left));
}

export function findByTag(
    bookmarks: readonly Bookmark[],
    tag: string,
): Bookmark[];
export function findByTag(
    bookmarks: readonly Bookmark[],
    tags: readonly string[],
): Bookmark[];
export function findByTag(
    bookmarks: readonly Bookmark[],
    tagOrTags: string | readonly string[],
): Bookmark[] {
    const tags = typeof tagOrTags === "string" ? [tagOrTags] : tagOrTags;
    return bookmarks.filter((bookmark) =>
        tags.every((tag) => bookmark.tags.includes(tag)),
    );
}

const DEFAULT_LIMIT = 25;

/** Keeps Bookmarks in memory and answers searches over them. */
export class SearchIndex<Item extends Bookmark = Bookmark> {
    static readonly maximumLimit = 100;

    private items: Item[] = [];
    private currentLimit = DEFAULT_LIMIT;

    constructor(initial: readonly Item[] = [], ...extra: Item[]) {
        this.items = [...initial, ...extra];
    }

    get size(): number {
        return this.items.length;
    }

    get limit(): number {
        return this.currentLimit;
    }

    set limit(value: number) {
        this.currentLimit = Math.min(value, SearchIndex.maximumLimit);
    }

    search(query: string, mode?: SearchMode): Item[] {
        return this.items
            .filter((item) => matchesWords(item, toWords(query), mode))
            .slice(0, this.currentLimit);
    }

    static fromPage({ items }: { items: Bookmark[] }): SearchIndex {
        return new SearchIndex(items);
    }

    protected reset(): void {
        this.items = [];
    }
}
