/** One page of a list that is read by cursor. */
export type CursorPageType<Item> = {
    /** The items of the page, at most `pageSize`. */
    items: Item[];
    /** Whether there is a page after this one. */
    hasNextPage: boolean;
    /**
     * The text that `parseCursor` reads to load the next page, safe in a URL.
     * Absent on the last page.
     */
    nextCursor?: string;
};

/** Arguments of `createCursorPage`. */
export type CreateCursorPageArgumentsType<Item> = {
    /**
     * What the query returned when asked for `pageSize + 1` rows. The extra
     * row says that there is a next page and is not part of this one.
     */
    items: readonly Item[];
    /** The most items of a page, a positive integer. */
    pageSize: number;
    /**
     * The values the query sorts by, from the last item of the page, such as
     * its date and id. It may hold a `Date` or a `bigint`.
     */
    getCursor: (item: Item) => unknown;
};
