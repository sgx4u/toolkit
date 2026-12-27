export type IteratePagesArgumentsType<Page, Cursor> = {
    /** Loads one page. `cursor` is `undefined` for the first one unless `initialCursor` is set. */
    getPage: (request: {
        /** Where the page starts. */
        cursor: Cursor | undefined;
        /** The signal of the call, to pass on to the request. */
        signal: AbortSignal | undefined;
    }) => Promise<Page>;
    /** Reads where the next page starts. `undefined`, `null` or `""` means there is none. */
    getNextCursor: (page: Page) => Cursor | null | undefined;
    /**
     * Where to start, such as the cursor an earlier run stopped at. It also
     * gives the type of the cursor, which is `string` without it: for numbers,
     * set it, such as to `0`.
     */
    initialCursor?: Cursor;
    /**
     * The most pages to load.
     *
     * @defaultValue no limit
     */
    maximumPages?: number;
    /** Ends the loop: it rejects with the abort reason. */
    signal?: AbortSignal | undefined;
};
