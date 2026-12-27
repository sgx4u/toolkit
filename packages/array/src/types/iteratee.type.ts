/**
 * A property key, or a function of an item, its index, and the source array.
 *
 * A key reads that one property. A dotted string such as `"address.city"` is
 * the property with that whole name, not a path.
 */
export type IterateeType<Item, Result = unknown> =
    | PropertyKey
    | ((item: Item, index: number, array: readonly Item[]) => Result);

/** A value that `<` and `>` order. `null` and `undefined` mean no value. */
export type ComparableType = number | bigint | string | Date | null | undefined;

/** A function that reports whether an item matches. A truthy result counts. */
export type PredicateType<Item> = (
    item: Item,
    index: number,
    array: readonly Item[],
) => unknown;
