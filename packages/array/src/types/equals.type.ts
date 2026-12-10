/**
 * Compares two items for equality.
 *
 * When a call omits `equals`, comparison is SameValueZero: `Object.is`,
 * except `-0` and `0` are equal, and `NaN` equals `NaN`.
 *
 * A custom `equals` should be an equivalence: every item equals itself,
 * the answer does not depend on which item is `left`, and two items equal
 * to a third equal each other. Functions do not promise which of the two
 * items they pass as `left`, and the set and multiset helpers can give
 * order-dependent answers for a relation such as "within 1 of".
 */
export type EqualsType<Item> = ({
    left,
    right,
}: {
    /** One of the two items. */
    left: Item;
    /** The item `left` is compared with. */
    right: Item;
}) => boolean;
