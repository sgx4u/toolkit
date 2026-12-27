/** What `sortByName` is asked for. */
export type SortByNameArgumentsType<Item> = {
    /** The items to sort; the array is not changed. */
    items: readonly Item[];
    /** The name an item is sorted by. */
    nameOf: (item: Item) => string;
    /** The locale whose order applies; English without one. */
    locale?: string | undefined;
};

/**
 * A new array sorted by name in a locale's order. A locale the runtime cannot
 * sort in gives the English order. Each name is read once.
 */
export function sortByName<Item>(
    sortByNameArguments: SortByNameArgumentsType<Item>,
): Item[] {
    const { items, nameOf, locale = "en" } = sortByNameArguments;
    // The names come first, so their check of the locale runs before the sort.
    const named = items.map((item) => ({ item, name: nameOf(item) }));
    const collator = new Intl.Collator([locale, "en"]);

    return named
        .sort((left, right) => collator.compare(left.name, right.name))
        .map((entry) => entry.item);
}
