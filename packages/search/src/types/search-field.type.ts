/**
 * What one searched field of an item may hold.
 *
 * A number is searched as its digits. A list is searched value by value.
 * `null` and `undefined` hold nothing.
 */
export type SearchFieldValueType =
    string | number | readonly (string | number)[] | null | undefined;

/** Where the text of a field comes from: a property name or a function. */
export type SearchFieldSourceType<Item> =
    (keyof Item & string) | ((item: Item) => SearchFieldValueType);
