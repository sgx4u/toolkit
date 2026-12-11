import type { DropLastWhileArgumentsType } from "./drop-last-while.type.js";
import { copyRange, readItem } from "../utils/array.util.js";
import { assertPredicate } from "../utils/iteratee.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Drops the trailing run of items that satisfy `predicate`.
 *
 * The scan walks from the end, then copies the prefix that remains, in
 * its original order. `[1, 2, 3, 4]` while `item > 2` returns `[1, 2]`.
 * An empty array, and an array whose every item matches, return a new
 * empty array. The input is not mutated. When the argument is an arguments
 * object, `predicate` is checked before `array`. A non-object argument
 * returns `undefined`. A non-array `array` returns `undefined`.
 *
 * @throws {@link TypeError} When `predicate` is not a function.
 */
export function dropLastWhile<Item>(
    dropLastWhileArguments: DropLastWhileArgumentsType<Item>,
): Item[] | undefined;
export function dropLastWhile(
    dropLastWhileArguments:
        null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function dropLastWhile(
    dropLastWhileArguments: object,
): unknown[] | undefined;
export function dropLastWhile(
    dropLastWhileArguments: unknown,
): unknown[] | undefined {
    const parsed = readArgumentRecord<DropLastWhileArgumentsType<unknown>>(
        dropLastWhileArguments,
    );
    if (parsed === undefined) return undefined;

    const predicate = assertPredicate({
        functionName: "dropLastWhile",
        name: "predicate",
        predicate: parsed.predicate,
    });
    const array = readArray(parsed.array);
    if (array === undefined) return undefined;

    let end = array.length;
    while (
        end > 0 &&
        predicate(readItem({ array, index: end - 1 }), end - 1, array)
    ) {
        end -= 1;
    }

    return copyRange({ array, start: 0, end });
}
