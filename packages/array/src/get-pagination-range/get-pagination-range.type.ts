/** One entry a pager shows: a 1-based page number, or a gap between pages. */
export type PaginationRangeEntryType = number | "gap";

export type GetPaginationRangeArgumentsType = {
    /** The 1-based current page, a positive integer. */
    page: number;
    /**
     * How many pages there are, a non-negative integer. `0` gives `[]`.
     */
    pageCount: number;
    /**
     * How many pages to show on each side of the current page.
     *
     * @defaultValue `1`
     */
    siblingCount?: number;
    /**
     * How many pages to show at the start and at the end.
     *
     * @defaultValue `1`
     */
    boundaryCount?: number;
};
