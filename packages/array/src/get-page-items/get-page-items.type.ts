export type GetPageItemsArgumentsType<Item> = {
    /** Items to page. The array is not mutated. */
    array: readonly Item[];
    /** The 1-based page number, a positive integer. A page past the end gives no items. */
    page: number;
    /** The most items on a page, a positive integer. */
    pageSize: number;
};
