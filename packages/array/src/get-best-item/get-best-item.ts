import type { GetBestItemArgumentsType } from "./get-best-item.type.js";
import { assertFunction } from "../utils/iteratee.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Returns the item that wins a left-to-right comparison.
 *
 * The first item is the champion. Each later item replaces it when
 * `isBetter(candidate, champion)` is true. An empty array returns
 * `undefined`. A value that is not an arguments object, or whose `array` is not
 * an array, returns `undefined`.
 *
 * A non-function `isBetter` throws `TypeError` before the array is checked.
 *
 * @returns The winning item, or `undefined` when there is nothing to compare.
 * @throws {@link TypeError} When `isBetter` is not a function.
 */
export function getBestItem<Item>(
    getBestItemArguments: GetBestItemArgumentsType<Item>,
): Item | undefined;
export function getBestItem(input: unknown): unknown;
export function getBestItem(input: unknown): unknown {
    const getBestItemArguments =
        readArgumentRecord<GetBestItemArgumentsType<unknown>>(input);
    if (getBestItemArguments === undefined) return undefined;

    assertFunction({
        functionName: "getBestItem",
        name: "isBetter",
        value: getBestItemArguments.isBetter,
    });
    const array = readArray(getBestItemArguments.array);
    if (array === undefined || array.length === 0) return undefined;

    const isBetter = getBestItemArguments.isBetter as (
        candidate: unknown,
        champion: unknown,
    ) => boolean;
    let champion = array[0] as unknown;
    for (let index = 1; index < array.length; index += 1) {
        const candidate = array[index] as unknown;
        if (isBetter(candidate, champion)) {
            champion = candidate;
        }
    }

    return champion;
}
