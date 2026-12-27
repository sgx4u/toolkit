import type {
    JoinByKeyArgumentsType,
    JoinByKeyPairType,
    JoinKindType,
} from "./join-by-key.type.js";
import type { IterateeType } from "../types/iteratee.type.js";
import { resolveIteratee } from "../utils/iteratee.util.js";
import { assertResultCount } from "../utils/result-limit.util.js";

/**
 * Joins two arrays on a key, as a SQL join does.
 *
 * Keys compare with SameValueZero. An item whose key is `null` or `undefined`
 * matches nothing, so it is an unmatched item of its side. Many-to-many keys
 * give every pair. Pairs follow left order, and for one left item the matching
 * right items keep right order. Unmatched right items of a `"right"` or `"full"` join come after
 * those pairs, in right order. `"inner"` is the default. An empty side gives
 * `[]` for `"inner"`, the unmatched items of the kept side for the other
 * kinds. Each pair is a new object and the inputs are not mutated.
 *
 * @returns Pairs `{ left, right }`. `right` is `undefined` only for an
 * unmatched left item of a `"left"` or `"full"` join, and `left` is
 * `undefined` only for an unmatched right item of a `"right"` or `"full"`
 * join.
 * @throws {@link RangeError} When the result would hold more than 1,000,000 pairs. It throws before building any.
 * @decision `null` and `undefined` keys match nothing, as `NULL` does in SQL, so that two items that both lack the field are not linked.
 * @example
 * joinByKey({
 *     left: [{ id: 1, name: "Ann" }, { id: 2, name: "Bo" }],
 *     right: [{ id: 1, team: "a" }],
 *     by: "id",
 * })
 * // [{ left: { id: 1, name: "Ann" }, right: { id: 1, team: "a" } }]
 * @see {@link zip} Pairs items by index instead of by key.
 * @see {@link getCartesianProduct} Pairs every item of each array, with no key.
 * @see {@link diffArraysByKey} Reports added, removed and updated keys instead of pairs.
 * @see {@link orderByKeys} Returns one item per key, in the order of the keys.
 */
export function joinByKey<Left, Right, Kind extends JoinKindType = "inner">(
    joinByKeyArguments: JoinByKeyArgumentsType<Left, Right, Kind>,
): JoinByKeyPairType<Left, Right, Kind>[] {
    const {
        left,
        right,
        kind = "inner",
        by,
        leftBy,
        rightBy,
    } = joinByKeyArguments;
    const rightKeys = right.map(
        resolveIteratee((rightBy ?? by) as IterateeType<Right>),
    );
    const leftKeys = left.map(
        resolveIteratee((leftBy ?? by) as IterateeType<Left>),
    );
    const rightByKey = new Map<unknown, Right[]>();
    right.forEach((item, index) => {
        const key = rightKeys[index];
        if (key === null || key === undefined) return;

        const group = rightByKey.get(key);
        if (group === undefined) rightByKey.set(key, [item]);
        else group.push(item);
    });

    const unmatchedLeft = kind === "left" || kind === "full" ? [undefined] : [];
    const matches = leftKeys.map((key) => rightByKey.get(key) ?? unmatchedLeft);
    const matchedKeys = new Set(leftKeys.filter((key) => rightByKey.has(key)));
    const unmatchedRight =
        kind === "right" || kind === "full"
            ? right.filter((_, index) => !matchedKeys.has(rightKeys[index]))
            : [];
    assertResultCount({
        functionName: "joinByKey",
        count: matches.reduce(
            (count, items) => count + items.length,
            unmatchedRight.length,
        ),
    });

    return [
        ...matches.flatMap((items, index) =>
            items.map((item) => ({ left: left[index], right: item })),
        ),
        ...unmatchedRight.map((item) => ({ left: undefined, right: item })),
    ] as JoinByKeyPairType<Left, Right, Kind>[];
}
