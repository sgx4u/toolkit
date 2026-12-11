import type { DropWhileArgumentsType } from "./drop-while.type.js";
import { copyRange, readItem } from "../utils/array.util.js";
import { assertPredicate } from "../utils/iteratee.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Drops the leading run of items that satisfy `predicate`.
 *
 * The first item that does not satisfy `predicate` starts the result.
 * An empty array, and an array whose every item matches, return a new
 * empty array. The result is a new dense array. The input is not
 * mutated. When the argument is an arguments object, `predicate` is checked
 * before `array`. A non-object argument returns `undefined`. A non-array
 * `array` returns `undefined`.
 *
 * @throws {@link TypeError} When `predicate` is not a function.
 */
export function dropWhile<Item>(
    dropWhileArguments: DropWhileArgumentsType<Item>,
): Item[] | undefined;
export function dropWhile(
    dropWhileArguments:
        null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function dropWhile(dropWhileArguments: object): unknown[] | undefined;
export function dropWhile(dropWhileArguments: unknown): unknown[] | undefined {
    const parsed =
        readArgumentRecord<DropWhileArgumentsType<unknown>>(dropWhileArguments);
    if (parsed === undefined) return undefined;

    const predicate = assertPredicate({
        functionName: "dropWhile",
        name: "predicate",
        predicate: parsed.predicate,
    });
    const array = readArray(parsed.array);
    if (array === undefined) return undefined;

    let start = 0;
    while (
        start < array.length &&
        predicate(readItem({ array, index: start }), start, array)
    ) {
        start += 1;
    }

    return copyRange({ array, start, end: array.length });
}
