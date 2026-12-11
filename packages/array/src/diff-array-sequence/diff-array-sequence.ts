import type { DiffArraySequenceArgumentsType } from "./diff-array-sequence.type.js";
import type { ArrayPatchType } from "../types/patch.type.js";
import { resolveEquals } from "../utils/equality.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";
import { sequencePatch } from "../utils/sequence.util.js";

/**
 * Returns a sequence patch that turns `first` into `second`.
 *
 * The patch is keep, insert, and remove runs from a longest common
 * subsequence, found as in `getLongestCommonSubsequence`. In each
 * changed stretch the removals come before the insertions. Items in a keep
 * run come from `second`. Either side not
 * being an array returns `undefined`. The inputs are not mutated.
 *
 * @returns The patch, or `undefined` when either side is not an array.
 * @throws {@link TypeError} When `equals` is present and is not a function.
 */
export function diffArraySequence<Item>(
    diffArraySequenceArguments: DiffArraySequenceArgumentsType<Item>,
): ArrayPatchType<Item>[] | undefined;
export function diffArraySequence(
    input: unknown,
): ArrayPatchType<unknown>[] | undefined;
export function diffArraySequence(
    input: unknown,
): ArrayPatchType<unknown>[] | undefined {
    const diffArraySequenceArguments =
        readArgumentRecord<DiffArraySequenceArgumentsType<unknown>>(input);
    if (diffArraySequenceArguments === undefined) return undefined;

    const first = readArray(diffArraySequenceArguments.first);
    const second = readArray(diffArraySequenceArguments.second);
    if (first === undefined || second === undefined) return undefined;

    return sequencePatch({
        first,
        second,
        equals: resolveEquals(
            diffArraySequenceArguments.equals,
            "diffArraySequence",
        ),
    });
}
