import type { TakeWhileArgumentsType } from "./take-while.type.js";
import { readItem } from "../utils/array.util.js";
import { assertPredicate } from "../utils/iteratee.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Returns the leading run of items that satisfy `predicate`.
 *
 * The copy stops before the first item that does not satisfy
 * `predicate`. An empty array, and an array whose first item fails,
 * return a new empty array. The result is a new dense array. The input
 * is not mutated. When the argument is an arguments object, `predicate` is
 * checked before `array`. A non-object argument returns `undefined`. A
 * non-array `array` returns `undefined`.
 *
 * @throws {@link TypeError} When `predicate` is not a function.
 */
export function takeWhile<Item>(
    takeWhileArguments: TakeWhileArgumentsType<Item>,
): Item[] | undefined;
export function takeWhile(
    takeWhileArguments:
        null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function takeWhile(takeWhileArguments: object): unknown[] | undefined;
export function takeWhile(takeWhileArguments: unknown): unknown[] | undefined {
    const parsed =
        readArgumentRecord<TakeWhileArgumentsType<unknown>>(takeWhileArguments);
    if (parsed === undefined) return undefined;

    const predicate = assertPredicate({
        functionName: "takeWhile",
        name: "predicate",
        predicate: parsed.predicate,
    });
    const array = readArray(parsed.array);
    if (array === undefined) return undefined;

    const result: unknown[] = [];
    for (let index = 0; index < array.length; index += 1) {
        const item = readItem({ array, index });
        if (!predicate(item, index, array)) {
            break;
        }

        result.push(item);
    }

    return result;
}
