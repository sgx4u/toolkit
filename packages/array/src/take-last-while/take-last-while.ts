import type { TakeLastWhileArgumentsType } from "./take-last-while.type.js";
import { copyRange, readItem } from "../utils/array.util.js";
import { assertPredicate } from "../utils/iteratee.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Returns the trailing run of items that satisfy `predicate`.
 *
 * The scan walks from the end to find where the run starts, then copies
 * that suffix in its original order. `[1, 2, 3, 4]` while `item > 2`
 * returns `[3, 4]`. An empty array, and an array whose last item fails,
 * return a new empty array. The input is not mutated. When the argument
 * is an arguments object, `predicate` is checked before `array`. A non-object
 * argument returns `undefined`. A non-array `array` returns `undefined`.
 *
 * @throws {@link TypeError} When `predicate` is not a function.
 */
export function takeLastWhile<Item>(
    takeLastWhileArguments: TakeLastWhileArgumentsType<Item>,
): Item[] | undefined;
export function takeLastWhile(
    takeLastWhileArguments:
        null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function takeLastWhile(
    takeLastWhileArguments: object,
): unknown[] | undefined;
export function takeLastWhile(
    takeLastWhileArguments: unknown,
): unknown[] | undefined {
    const parsed = readArgumentRecord<TakeLastWhileArgumentsType<unknown>>(
        takeLastWhileArguments,
    );
    if (parsed === undefined) return undefined;

    const predicate = assertPredicate({
        functionName: "takeLastWhile",
        name: "predicate",
        predicate: parsed.predicate,
    });
    const array = readArray(parsed.array);
    if (array === undefined) return undefined;

    let start = array.length;
    while (start > 0) {
        const index = start - 1;
        if (!predicate(readItem({ array, index }), index, array)) {
            break;
        }
        start = index;
    }

    return copyRange({ array, start, end: array.length });
}
