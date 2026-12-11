import type { InterleaveArgumentsType } from "./interleave.type.js";
import { readItem } from "../utils/array.util.js";
import {
    readArrayList,
    readArraysArguments,
} from "../utils/argument-record.util.js";

/**
 * Reads arrays in round-robin order and returns a new array.
 *
 * The first items are taken first, then the second items, and so on. An
 * exhausted array is skipped. An empty list returns `[]`. A slot that is
 * not an array returns `undefined`. The inputs are not mutated.
 *
 * A bare list of arrays is the same as `{ arrays }`.
 */
export function interleave<Item>(arrays: readonly (readonly Item[])[]): Item[];
export function interleave<Item>(
    interleaveArguments: InterleaveArgumentsType<Item>,
): Item[] | undefined;
export function interleave(
    interleaveArguments:
        null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function interleave(interleaveArguments: object): unknown[] | undefined;
export function interleave(
    interleaveArguments: unknown,
): unknown[] | undefined {
    const resolved =
        readArraysArguments<InterleaveArgumentsType<unknown>>(
            interleaveArguments,
        );
    if (resolved === undefined) return undefined;

    const arrays = readArrayList<unknown>(resolved.arrays);
    if (arrays === undefined) return undefined;

    return roundRobin(arrays);
}

/** Takes one item from each array that still has one, then repeats. */
function roundRobin(arrays: readonly (readonly unknown[])[]): unknown[] {
    let longest = 0;
    for (const array of arrays) {
        if (array.length > longest) {
            longest = array.length;
        }
    }

    const result: unknown[] = [];
    for (let index = 0; index < longest; index += 1) {
        for (const array of arrays) {
            if (index < array.length) {
                result.push(readItem({ array, index }));
            }
        }
    }

    return result;
}
