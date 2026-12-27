import type { DiffArraySequenceArgumentsType } from "./diff-array-sequence.type.js";
import type { ArrayPatchType } from "../types/patch.type.js";
import { sameValueZero } from "../utils/equality.util.js";
import { findCommonIndexes } from "../utils/sequence.util.js";

/**
 * Returns a patch that turns `first` into `second`.
 *
 * The patch keeps a longest common subsequence of the two arrays, found as in
 * `getLongestCommonSubsequence`, and removes and inserts the rest, as `keep`,
 * `remove` and `insert` runs (see `ArrayPatchType`). A `keep` run holds the
 * matching items of `second`, a `remove` run holds the removed items of
 * `first`, and an `insert` run holds the new items. In each changed stretch the
 * removal comes before the insertion. The patch never has an empty run, and two
 * runs of one type never follow each other. Two empty arrays give `[]`, equal
 * arrays give one `keep` run, and an empty `first` or `second` gives one
 * `insert` or `remove` run.
 *
 * Apply the patch to `first` with `applyArrayPatch` and the same `equals`. The
 * result equals `second` under `equals`. With a custom `equals`, a `keep` run
 * copies the item from `first`, so a field `equals` ignores keeps its value
 * from `first`.
 *
 * Time grows with the input length times the number of differences, and extra
 * memory with the input length. Two arrays that share every item but in a
 * different order, such as one and its reverse, are the slowest case. A custom
 * `equals` cannot be hashed and runs on the whole arrays.
 *
 * The inputs are not mutated.
 *
 * @decision Under the default equality, items that appear in only one input are set aside with a `Set` before the diff, because without it two unrelated 100,000-item arrays take 17 seconds.
 * @example
 * diffArraySequence({ first: [1, 2, 3], second: [1, 3, 4] })
 * // [{ type: "keep", items: [1] }, { type: "remove", items: [2] },
 * //  { type: "keep", items: [3] }, { type: "insert", items: [4] }]
 * @see {@link applyArrayPatch} Applies the patch this function returns.
 * @see {@link getLongestCommonSubsequence} Returns only the kept items.
 * @see {@link diffArraysByKey} Compares by identity instead of by position.
 */
export function diffArraySequence<Item>({
    first,
    second,
    equals = sameValueZero,
}: DiffArraySequenceArgumentsType<Item>): ArrayPatchType<Item>[] {
    const { firstIndexes, secondIndexes } = findCommonIndexes({
        first,
        second,
        equals,
    });
    const patch: ArrayPatchType<Item>[] = [];
    let firstStart = 0;
    let secondStart = 0;

    for (let match = 0; match < firstIndexes.length; match += 1) {
        const firstIndex = firstIndexes[match]!;
        const secondIndex = secondIndexes[match]!;
        addChange(firstIndex, secondIndex);

        const last = patch.at(-1);
        if (last?.type === "keep") {
            last.items.push(second[secondIndex]!);
        } else {
            patch.push({ type: "keep", items: [second[secondIndex]!] });
        }

        firstStart = firstIndex + 1;
        secondStart = secondIndex + 1;
    }

    addChange(first.length, second.length);

    return patch;

    /** Adds the removal, then the insertion, of the items before the next match. */
    function addChange(firstEnd: number, secondEnd: number): void {
        if (firstStart < firstEnd) {
            patch.push({
                type: "remove",
                items: first.slice(firstStart, firstEnd),
            });
        }

        if (secondStart < secondEnd) {
            patch.push({
                type: "insert",
                items: second.slice(secondStart, secondEnd),
            });
        }
    }
}
