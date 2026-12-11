import type { PredicateType } from "../types/iteratee.type.js";
import type { UpdateWhereArgumentsType } from "./update-where.type.js";
import { copyArray } from "../utils/array.util.js";
import { assertFunction, assertPredicate } from "../utils/iteratee.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";
import { typeError } from "../utils/errors.util.js";

/**
 * Updates the first matching item, or every match, and returns a new array.
 *
 * `all` defaults to false. When nothing matches, the result is a shallow
 * copy. The predicate receives the source array, so an earlier update is
 * not visible to a later call. `updater` is a function `(item, index) => item`. A present predicate
 * or updater that is not a function throws before the source array is read.
 * The input is not mutated.
 *
 * @returns The new array, or `undefined` when `array` is not an array.
 * @throws {@link TypeError} When `predicate` or `updater` is missing or is not a function, or `all` is present and is not a boolean, even when `array` is not an array.
 */
export function updateWhere<Item>(
    updateWhereArguments: UpdateWhereArgumentsType<Item>,
): Item[] | undefined {
    const resolved =
        readArgumentRecord<UpdateWhereArgumentsType<Item>>(
            updateWhereArguments,
        );
    if (resolved === undefined) return undefined;

    const predicate = assertPredicate<Item>({
        functionName: "updateWhere",
        name: "predicate",
        predicate: resolved.predicate,
    });
    const updater = assertUpdater<Item>(resolved.updater);
    if (resolved.all !== undefined && typeof resolved.all !== "boolean") {
        throw typeError({
            functionName: "updateWhere",
            name: "all",
            requirement: "a boolean",
            received: resolved.all,
        });
    }
    const array = readArray<Item>(resolved.array);
    if (array === undefined) return undefined;

    return replaceMatches({
        array,
        predicate,
        updater,
        all: resolved.all === true,
    });
}

/**
 * Checks that `updater` is a function.
 *
 * @throws {@link TypeError} When `updater` is not a function.
 */
function assertUpdater<Item>(
    updater: unknown,
): (item: Item, index: number) => Item {
    assertFunction({
        functionName: "updateWhere",
        name: "updater",
        value: updater,
    });
    return updater as (item: Item, index: number) => Item;
}

/**
 * Copies `array`, replacing the first match or every match.
 *
 * @returns The new array. A miss is a shallow copy.
 */
function replaceMatches<Item>({
    array,
    predicate,
    updater,
    all,
}: {
    array: readonly Item[];
    predicate: PredicateType<Item>;
    updater: (item: Item, index: number) => Item;
    all: boolean;
}): Item[] {
    const copy = copyArray(array);
    for (let index = 0; index < array.length; index += 1) {
        const item = array[index] as Item;
        if (!predicate(item, index, array)) {
            continue;
        }

        copy[index] = updater(item, index);
        if (!all) {
            break;
        }
    }

    return copy;
}
