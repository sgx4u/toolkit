import type { FlattenArgumentsType } from "./flatten.type.js";
import { copyArray, readItem } from "../utils/array.util.js";
import { assertNonNegativeInteger } from "../utils/number.util.js";
import {
    readArray,
    readArrayArguments,
} from "../utils/argument-record.util.js";

/**
 * Flattens nested arrays by `depth` levels and returns a new array.
 *
 * Pass a bare array to flatten one level, or `{ array, depth }`. `depth`
 * defaults to `1`. `0` returns a shallow copy. Only arrays are opened.
 * Sets, strings, typed arrays, and other iterables stay as single items.
 * A present `depth` is checked before the source array is read. The input
 * is not mutated.
 *
 * @returns The flattened array, or `undefined` when the source is not an array.
 * @throws {@link TypeError} When `depth` is present and is not a number.
 * @throws {@link RangeError} When `depth` is negative, fractional, or not finite.
 */
export function flatten(array: readonly unknown[]): unknown[];
export function flatten(
    flattenArguments: FlattenArgumentsType,
): unknown[] | undefined;
export function flatten(
    input: null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function flatten(input: object): unknown[] | undefined;
export function flatten(input: unknown): unknown[] | undefined {
    const resolved = readArrayArguments<FlattenArgumentsType>(input);
    if (resolved === undefined) return undefined;
    if (resolved.depth !== undefined) {
        assertNonNegativeInteger({
            functionName: "flatten",
            name: "depth",
            value: resolved.depth,
        });
    }

    const array = readArray(resolved.array);
    if (array === undefined) return undefined;

    const depth = resolved.depth === undefined ? 1 : resolved.depth;
    return flattenToDepth({ array, depth });
}

/**
 * Opens `depth` levels of nested arrays.
 *
 * @returns A new dense array.
 */
function flattenToDepth({
    array,
    depth,
}: {
    array: readonly unknown[];
    depth: number;
}): unknown[] {
    if (depth === 0) return copyArray(array);

    const result: unknown[] = [];
    const stack: Array<{
        source: readonly unknown[];
        index: number;
        remaining: number;
    }> = [{ source: array, index: 0, remaining: depth }];
    while (stack.length > 0) {
        const current = stack[stack.length - 1];
        if (current === undefined || current.index >= current.source.length) {
            stack.pop();
            continue;
        }

        const item = readItem({ array: current.source, index: current.index });
        current.index += 1;
        if (Array.isArray(item) && current.remaining > 0) {
            stack.push({
                source: item,
                index: 0,
                remaining: current.remaining - 1,
            });
            continue;
        }

        result.push(item);
    }

    return result;
}
