import type { DiffArraysByKeyArgumentsType } from "./diff-arrays-by-key.type.js";
import type { KeyedArrayDiffType } from "../types/patch.type.js";
import { sameValueZero } from "../utils/equality.util.js";
import { resolveIteratee } from "../utils/iteratee.util.js";

/**
 * Compares two arrays by key.
 *
 * An item is identified by its key. A key only in `second` is `added`, and a
 * key only in `first` is `removed`, both in the order of their array. For a key
 * in both arrays, a pair that `equals` calls different is `updated`. An equal
 * pair at a different index is `moved`, with `from` and `to` the indexes in
 * `first` and `second`. An equal pair at the same index is `unchanged`.
 * `updated`, `moved` and `unchanged` follow the order of `second`.
 *
 * The first item with a key in each array is the one that is compared. Empty
 * arrays give empty groups. Every group is a new array and the inputs are not
 * mutated.
 *
 * @returns An object with the groups `added`, `removed` and `unchanged`
 * (arrays of items), `updated` (`{ previous, next }` pairs) and `moved`
 * (`{ item, from, to }` entries).
 * @decision A pair that `equals` calls different is reported only as `updated`, even when its index also changed, so a change is never listed twice.
 * @decision A later item whose key an earlier item of the same array already has is not compared: in `second` it is `added`, in `first` it is `removed`.
 * @example
 * diffArraysByKey({
 *     first: [{ id: 1, name: "a" }, { id: 2, name: "b" }],
 *     second: [{ id: 1, name: "z" }, { id: 3, name: "c" }],
 *     by: "id",
 *     equals: ({ left, right }) => left.name === right.name,
 * })
 * // added: [{ id: 3, name: "c" }], removed: [{ id: 2, name: "b" }],
 * // updated: [{ previous: { id: 1, name: "a" }, next: { id: 1, name: "z" } }],
 * // moved: [], unchanged: []
 * @see {@link diffArraySequence} Compares by position and returns a patch.
 * @see {@link joinByKey} Pairs items of two arrays that share a key.
 * @see {@link upsertByKey} Merges the second array into the first by key.
 */
export function diffArraysByKey<Item>({
    first,
    second,
    by,
    equals = sameValueZero,
}: DiffArraysByKeyArgumentsType<Item>): KeyedArrayDiffType<Item> {
    const readKey = resolveIteratee(by);
    const firstKeys = first.map((item, index) => readKey(item, index, first));
    const secondKeys = second.map((item, index) =>
        readKey(item, index, second),
    );
    const firstIndexByKey = readFirstIndexes(firstKeys);
    const secondIndexByKey = readFirstIndexes(secondKeys);
    const diff: KeyedArrayDiffType<Item> = {
        added: [],
        removed: [],
        updated: [],
        moved: [],
        unchanged: [],
    };

    second.forEach((item, to) => {
        const from = firstIndexByKey.get(secondKeys[to]);
        if (from === undefined || secondIndexByKey.get(secondKeys[to]) !== to) {
            diff.added.push(item);
            return;
        }

        const previous = first[from]!;
        if (!equals({ left: previous, right: item })) {
            diff.updated.push({ previous, next: item });
        } else if (from !== to) {
            diff.moved.push({ item, from, to });
        } else {
            diff.unchanged.push(item);
        }
    });

    first.forEach((item, from) => {
        if (
            !secondIndexByKey.has(firstKeys[from]) ||
            firstIndexByKey.get(firstKeys[from]) !== from
        ) {
            diff.removed.push(item);
        }
    });

    return diff;
}

/** Maps each key to the index of its first occurrence. */
function readFirstIndexes(keys: readonly unknown[]): Map<unknown, number> {
    const indexes = new Map<unknown, number>();
    keys.forEach((key, index) => {
        if (!indexes.has(key)) indexes.set(key, index);
    });

    return indexes;
}
