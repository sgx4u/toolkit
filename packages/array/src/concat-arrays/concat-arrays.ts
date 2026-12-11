import type { ConcatArraysArgumentsType } from "./concat-arrays.type.js";
import { readItem } from "../utils/array.util.js";
import {
    readArrayList,
    readArraysArguments,
} from "../utils/argument-record.util.js";

/**
 * Concatenates arrays and returns a new array.
 *
 * A slot that is not an array returns `undefined`. An empty list returns
 * `[]`. The inputs are not mutated. Holes become `undefined`.
 *
 * A bare list of arrays is the same as `{ arrays }`.
 */
export function concatArrays<Item>(
    arrays: readonly (readonly Item[])[],
): Item[];
export function concatArrays<Item>(
    concatArraysArguments: ConcatArraysArgumentsType<Item>,
): Item[] | undefined;
export function concatArrays(
    concatArraysArguments:
        null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function concatArrays(
    concatArraysArguments: object,
): unknown[] | undefined;
export function concatArrays(
    concatArraysArguments: unknown,
): unknown[] | undefined {
    const resolved = readArraysArguments<ConcatArraysArgumentsType<unknown>>(
        concatArraysArguments,
    );
    if (resolved === undefined) return undefined;

    const arrays = readArrayList<unknown>(resolved.arrays);
    if (arrays === undefined) return undefined;

    return concatenate(arrays);
}

/**
 * Copies every item.
 *
 * @returns A new dense array.
 */
function concatenate(arrays: readonly (readonly unknown[])[]): unknown[] {
    const result: unknown[] = [];
    for (const array of arrays) {
        for (let index = 0; index < array.length; index += 1) {
            result.push(readItem({ array, index }));
        }
    }

    return result;
}
