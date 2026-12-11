import type { FindIndexesArgumentsType } from "./find-indexes.type.js";
import { readItem } from "../utils/array.util.js";
import { assertPredicate } from "../utils/iteratee.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Returns every index whose item satisfies `predicate`, in order.
 *
 * An empty array, and an array with no match, return a new empty array.
 * A hole is passed to `predicate` as `undefined`. The array is not
 * mutated. When the argument is an arguments object, `predicate` is checked
 * before `array`, so a bad predicate throws even when `array` is not an
 * array. A non-object argument returns `undefined`. A non-array `array`
 * returns `undefined` after `predicate` has been checked.
 *
 * @throws {@link TypeError} When `predicate` is not a function.
 */
export function findIndexes<Item>(
    findIndexesArguments: FindIndexesArgumentsType<Item>,
): number[] | undefined;
export function findIndexes(
    findIndexesArguments:
        null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function findIndexes(findIndexesArguments: object): number[] | undefined;
export function findIndexes(
    findIndexesArguments: unknown,
): number[] | undefined {
    const parsed =
        readArgumentRecord<FindIndexesArgumentsType<unknown>>(
            findIndexesArguments,
        );
    if (parsed === undefined) return undefined;

    const predicate = assertPredicate({
        functionName: "findIndexes",
        name: "predicate",
        predicate: parsed.predicate,
    });
    const array = readArray(parsed.array);
    if (array === undefined) return undefined;

    const indexes: number[] = [];
    for (let index = 0; index < array.length; index += 1) {
        if (predicate(readItem({ array, index }), index, array)) {
            indexes.push(index);
        }
    }

    return indexes;
}
