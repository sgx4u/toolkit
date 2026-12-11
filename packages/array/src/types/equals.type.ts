/**
 * Compares two items for equality.
 *
 * When a call omits `equals`, comparison is SameValueZero: `Object.is`,
 * except `-0` and `0` are equal, and `NaN` equals `NaN`.
 *
 * A custom `equals` should be an equivalence: every item equals itself,
 * the answer does not depend on which item is `left`, and two items equal
 * to a third equal each other. The set and multiset helpers can give
 * order-dependent answers for a relation such as "within 1 of".
 *
 * `left` is always the item from the earlier input: `array` or `first`
 * before `item`, `value`, `values`, `of`, `other`, `others` or `second`, an earlier array in `arrays` before a later one, and
 * within one array the item at the lower index.
 */
export type EqualsType<Item> = ({
    left,
    right,
}: {
    /** The item from the earlier input, or at the lower index. */
    left: Item;
    /** The item from the later input, or at the higher index. */
    right: Item;
}) => boolean;
