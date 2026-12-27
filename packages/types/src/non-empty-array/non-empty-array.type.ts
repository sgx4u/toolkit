/**
 * An array with at least one item.
 *
 * Its first item is typed without `undefined`. An ordinary array cannot be
 * assigned to it without a check, and it can be used wherever an array is
 * expected. Wrap it in `Readonly` for the read-only form.
 *
 * @example
 * const hosts: NonEmptyArray<string> = ["a"]; // [] is an error
 *
 * @see {@link TupleOf}
 */
export type NonEmptyArray<Item> = [Item, ...Item[]];
