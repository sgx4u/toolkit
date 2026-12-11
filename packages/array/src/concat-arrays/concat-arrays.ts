import type { ConcatArraysArgumentsType } from "./concat-arrays.type.js";
import { readItem } from "../utils/array.util.js";
import {
    readArrayList,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Concatenates arrays and returns a new array.
 *
 * `skipEmpty` defaults to false. `true` ignores arrays whose length is
 * `0`. A slot that is not an array returns `undefined`. An empty list
 * returns `[]`. The inputs are not mutated. Holes become `undefined`.
 */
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
    const resolved = readArgumentRecord<ConcatArraysArgumentsType<unknown>>(
        concatArraysArguments,
    );
    if (resolved === undefined) return undefined;

    const arrays = readArrayList<unknown>(resolved.arrays);
    if (arrays === undefined) return undefined;

    return concatenate({ arrays, skipEmpty: resolved.skipEmpty === true });
}

/**
 * Copies every item, optionally skipping empty arrays.
 *
 * @param skipEmpty - Whether length `0` arrays are ignored.
 * @returns A new dense array.
 */
function concatenate({
    arrays,
    skipEmpty,
}: {
    arrays: readonly (readonly unknown[])[];
    skipEmpty: boolean;
}): unknown[] {
    const result: unknown[] = [];
    for (const array of arrays) {
        if (skipEmpty && array.length === 0) {
            continue;
        }

        for (let index = 0; index < array.length; index += 1) {
            result.push(readItem({ array, index }));
        }
    }

    return result;
}
