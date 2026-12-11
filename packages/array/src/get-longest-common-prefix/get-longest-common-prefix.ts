import type { GetLongestCommonPrefixArgumentsType } from "./get-longest-common-prefix.type.js";
import type { EqualsType } from "../types/equals.type.js";
import { resolveEquals } from "../utils/equality.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";
import { commonPrefix } from "../utils/sequence.util.js";

/**
 * Returns the shared leading items.
 *
 * Result items come from `first`. Either side not being an array returns
 * `undefined`. The inputs are not mutated.
 *
 * @returns A new array of the shared prefix, or `undefined` when either side is not an array.
 * @throws {@link TypeError} When `equals` is present and is not a function.
 */
export function getLongestCommonPrefix<Item>(
    getLongestCommonPrefixArguments: GetLongestCommonPrefixArgumentsType<Item>,
): Item[] | undefined;
export function getLongestCommonPrefix(input: unknown): unknown[] | undefined;
export function getLongestCommonPrefix(input: unknown): unknown[] | undefined {
    const getLongestCommonPrefixArguments =
        readArgumentRecord<GetLongestCommonPrefixArgumentsType<unknown>>(input);
    if (getLongestCommonPrefixArguments === undefined) return undefined;

    const equals = resolveEquals(
        getLongestCommonPrefixArguments.equals as
            EqualsType<unknown> | undefined,
        "getLongestCommonPrefix",
    );
    const first = readArray(getLongestCommonPrefixArguments.first);
    const second = readArray(getLongestCommonPrefixArguments.second);
    if (first === undefined || second === undefined) return undefined;

    return commonPrefix({ first, second, equals });
}
