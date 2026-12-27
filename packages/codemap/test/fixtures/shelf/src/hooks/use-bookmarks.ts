import type { Bookmark } from "../bookmarks/bookmark.schema";

/** Keeps the Bookmarks with a Tag, or all of them without one. */
export function useBookmarks(
    bookmarks: readonly Bookmark[],
    tag?: string,
): Bookmark[] {
    return bookmarks.filter(
        (bookmark) => tag === undefined || bookmark.tags.includes(tag),
    );
}
