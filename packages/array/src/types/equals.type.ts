/**
 * Compares two items for equality.
 *
 * When a call omits `equals`, comparison is SameValueZero: `===`, except that
 * `NaN` equals `NaN`.
 *
 * `left` is always the item from the earlier input: `array` or `first` before
 * `value`, `values`, `other`, `others` or `second`, an earlier array in
 * `arrays` before a later one, and within one array the item at the lower
 * index.
 */
export type EqualsType<Item> = (items: {
    /** The item from the earlier input, or at the lower index. */
    left: Item;
    /** The item from the later input, or at the higher index. */
    right: Item;
}) => boolean;
