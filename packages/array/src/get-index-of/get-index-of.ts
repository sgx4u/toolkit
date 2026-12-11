import type { GetIndexOfArgumentsType } from "./get-index-of.type.js";
import { readItem } from "../utils/array.util.js";
import { resolveEquals } from "../utils/equality.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Returns the first index of `value`, searching forward.
 *
 * Comparison is SameValueZero unless `equals` is set: `NaN` matches
 * `NaN`, and `-0` matches `0`. A negative `fromIndex` counts from the end
 * and is clamped to `0`, so `-Infinity` searches from the start and
 * `Infinity` finds nothing, as in `Array#indexOf`. Any other non-integer
 * `fromIndex`, `NaN` included, returns `undefined`. A missing value returns `undefined`, not `-1`. A hole is read as
 * `undefined`. The array is not mutated. A non-array `array`, or a
 * non-object argument, returns `undefined`.
 *
 * @returns The first matching index at or after `fromIndex`, or `undefined` when there is no match.
 * @throws {@link TypeError} When `equals` is present and is not a function.
 */
export function getIndexOf<Item>(
    getIndexOfArguments: GetIndexOfArgumentsType<Item>,
): number | undefined;
export function getIndexOf(
    getIndexOfArguments:
        null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function getIndexOf(getIndexOfArguments: object): number | undefined;
export function getIndexOf(getIndexOfArguments: unknown): number | undefined {
    const parsed =
        readArgumentRecord<GetIndexOfArgumentsType<unknown>>(
            getIndexOfArguments,
        );
    if (parsed === undefined) return undefined;

    const equals = resolveEquals(parsed.equals, "getIndexOf");
    const array = readArray(parsed.array);
    if (array === undefined) return undefined;

    const fromIndex = resolveForwardStart({
        fromIndex: parsed.fromIndex,
        length: array.length,
    });
    if (fromIndex === undefined) return undefined;

    for (let index = fromIndex; index < array.length; index += 1) {
        if (equals({ left: readItem({ array, index }), right: parsed.value })) {
            return index;
        }
    }

    return undefined;
}

/**
 * Resolves a forward search start.
 *
 * An omitted index starts at `0`. A negative index counts from the end
 * and is clamped to `0`. `Infinity` and `-Infinity` follow the same rules.
 * Any other non-integer returns `undefined`.
 */
function resolveForwardStart({
    fromIndex,
    length,
}: {
    fromIndex: unknown;
    length: number;
}): number | undefined {
    if (fromIndex === undefined) return 0;
    if (typeof fromIndex !== "number") return undefined;
    // An infinite index is clamped as the native method does.
    if (!Number.isInteger(fromIndex) && Math.abs(fromIndex) !== Infinity) {
        return undefined;
    }

    if (fromIndex < 0) return Math.max(length + fromIndex, 0);

    // `+ 0` turns `-0` into `0`.
    return fromIndex + 0;
}
