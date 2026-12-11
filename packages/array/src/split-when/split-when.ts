import type { SplitWhenArgumentsType } from "./split-when.type.js";
import { copyRange, readItem } from "../utils/array.util.js";
import { assertPredicate } from "../utils/iteratee.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Splits an array at the first item that satisfies `predicate`.
 *
 * That item starts the right side. When no item matches, the right side
 * is a new empty array and the left side is a dense copy. Both sides are
 * new arrays. Holes become `undefined`. The input is not mutated. When
 * the argument is an arguments object, `predicate` is checked before `array`.
 * A non-object argument returns `undefined`. A non-array `array` returns
 * `undefined`.
 *
 * @throws {@link TypeError} When `predicate` is not a function.
 */
export function splitWhen<Item>(
    splitWhenArguments: SplitWhenArgumentsType<Item>,
): [Item[], Item[]] | undefined;
export function splitWhen(
    splitWhenArguments:
        null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function splitWhen(
    splitWhenArguments: object,
): [unknown[], unknown[]] | undefined;
export function splitWhen(
    splitWhenArguments: unknown,
): [unknown[], unknown[]] | undefined {
    const parsed =
        readArgumentRecord<SplitWhenArgumentsType<unknown>>(splitWhenArguments);
    if (parsed === undefined) return undefined;

    const predicate = assertPredicate({
        functionName: "splitWhen",
        name: "predicate",
        predicate: parsed.predicate,
    });
    const array = readArray(parsed.array);
    if (array === undefined) return undefined;

    let splitIndex = array.length;
    for (let index = 0; index < array.length; index += 1) {
        if (predicate(readItem({ array, index }), index, array)) {
            splitIndex = index;
            break;
        }
    }

    return [
        copyRange({ array, start: 0, end: splitIndex }),
        copyRange({ array, start: splitIndex, end: array.length }),
    ];
}
