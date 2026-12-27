import type { ApplyArrayPatchArgumentsType } from "./apply-array-patch.type.js";
import { sameValueZero } from "../utils/equality.util.js";

/**
 * Applies a patch to an array and returns the new array.
 *
 * `keep` copies the next source items, `remove` skips them, and `insert`
 * appends items without reading the source. A `keep` or `remove` run reads as
 * many source items as it has items, and each must match its run item under
 * `equals`. A `keep` copies the source item, not the run item. An `insert` run
 * can be of any length. The runs must use up the whole array. An empty patch on
 * an empty array gives `[]`. The result is a new array and the inputs are not
 * mutated.
 *
 * @returns The new array, or `undefined` when a run does not match, reads
 * past the end of the array, or leaves source items over.
 * @example
 * applyArrayPatch({
 *     array: [1, 2],
 *     patch: [
 *         { type: "keep", items: [1] },
 *         { type: "insert", items: [9] },
 *         { type: "remove", items: [2] },
 *     ],
 * }) // [1, 9]
 * @see {@link diffArraySequence} Makes the patch this function applies.
 */
export function applyArrayPatch<Item>({
    array,
    patch,
    equals = sameValueZero,
}: ApplyArrayPatchArgumentsType<Item>): Item[] | undefined {
    const result: Item[] = [];
    let cursor = 0;

    for (const { type, items } of patch) {
        if (type === "insert") {
            for (const item of items) result.push(item);
            continue;
        }

        for (const item of items) {
            if (
                cursor >= array.length ||
                !equals({ left: array[cursor]!, right: item })
            ) {
                return undefined;
            }

            if (type === "keep") result.push(array[cursor]!);
            cursor += 1;
        }
    }

    return cursor === array.length ? result : undefined;
}
