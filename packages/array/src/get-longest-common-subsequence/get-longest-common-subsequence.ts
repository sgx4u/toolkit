import type { GetLongestCommonSubsequenceArgumentsType } from "./get-longest-common-subsequence.type.js";
import type { EqualsType } from "../types/equals.type.js";
import { resolveEquals } from "../utils/equality.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";
import { longestCommonSubsequence } from "../utils/sequence.util.js";

/**
 * Returns one longest common subsequence.
 *
 * Result items come from `first`. A shared prefix and a shared suffix are
 * always part of the result. The part between them is matched with Myers'
 * algorithm, in time that grows with the input length times the number of
 * edits and memory that grows with the input length. When several
 * subsequences have the same length, the choice is fixed for the same
 * inputs. Either side not being an array returns `undefined`. The inputs are not mutated.
 *
 * @returns A new array of shared items, or `undefined` when either side is not an array.
 * @throws {@link TypeError} When `equals` is present and is not a function.
 */
export function getLongestCommonSubsequence<Item>(
    getLongestCommonSubsequenceArguments: GetLongestCommonSubsequenceArgumentsType<Item>,
): Item[] | undefined;
export function getLongestCommonSubsequence(
    input: unknown,
): unknown[] | undefined;
export function getLongestCommonSubsequence(
    input: unknown,
): unknown[] | undefined {
    const getLongestCommonSubsequenceArguments =
        readArgumentRecord<GetLongestCommonSubsequenceArgumentsType<unknown>>(
            input,
        );
    if (getLongestCommonSubsequenceArguments === undefined) return undefined;

    const first = readArray(getLongestCommonSubsequenceArguments.first);
    const second = readArray(getLongestCommonSubsequenceArguments.second);
    if (first === undefined || second === undefined) return undefined;

    return longestCommonSubsequence({
        first,
        second,
        equals: resolveEquals(
            getLongestCommonSubsequenceArguments.equals as
                EqualsType<unknown> | undefined,
            "getLongestCommonSubsequence",
        ),
    });
}
