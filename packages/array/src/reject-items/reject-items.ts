import type { RejectItemsArgumentsType } from "./reject-items.type.js";
import { readItem } from "../utils/array.util.js";
import { assertPredicate } from "../utils/iteratee.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Returns the items for which `predicate` is false.
 *
 * This is the complement of a filter: an item is kept when `predicate`
 * returns a falsy result. An empty array, and an array whose every item
 * matches, return a new empty array. The result is a new dense array.
 * The input is not mutated. When the argument is an arguments object,
 * `predicate` is checked before `array`. A non-object argument returns
 * `undefined`. A non-array `array` returns `undefined`.
 *
 * @throws {@link TypeError} When `predicate` is not a function.
 */
export function rejectItems<Item>(
    rejectItemsArguments: RejectItemsArgumentsType<Item>,
): Item[] | undefined;
export function rejectItems(
    rejectItemsArguments:
        null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function rejectItems(
    rejectItemsArguments: object,
): unknown[] | undefined;
export function rejectItems(
    rejectItemsArguments: unknown,
): unknown[] | undefined {
    const parsed =
        readArgumentRecord<RejectItemsArgumentsType<unknown>>(
            rejectItemsArguments,
        );
    if (parsed === undefined) return undefined;

    const predicate = assertPredicate({
        functionName: "rejectItems",
        name: "predicate",
        predicate: parsed.predicate,
    });
    const array = readArray(parsed.array);
    if (array === undefined) return undefined;

    const result: unknown[] = [];
    for (let index = 0; index < array.length; index += 1) {
        const item = readItem({ array, index });
        if (!predicate(item, index, array)) {
            result.push(item);
        }
    }

    return result;
}
