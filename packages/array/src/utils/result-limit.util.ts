import { rangeError } from "./errors.util.js";

/**
 * The most values a function that builds its whole result may return.
 *
 * The result is built in memory at once, so a count past this would stall or
 * exhaust memory before returning. Checking the count first turns that into an
 * immediate `RangeError`.
 */
export const maximumResultCount = 1_000_000;

/**
 * The most items a function may place across all the arrays it returns.
 *
 * A million arrays of a million items each pass {@link maximumResultCount}
 * and still exhaust memory, so a result of arrays is also limited by the
 * items inside it.
 */
const maximumItemCount = 10_000_000;

/**
 * @param count - The exact number of results the call would build.
 * @param results - The plural noun for one result, such as `"subsets"`.
 * @param received - The value of `name`, the argument that drives the count.
 * @param itemsPerResult - How many items one result holds, on average, for a
 * result of arrays. Leave it out when each result is one value.
 * @throws {@link RangeError} When `count` is more than {@link maximumResultCount} or is `NaN`, or the results would hold more than 10,000,000 items in all.
 */
export function assertResultCount({
    functionName,
    name,
    received,
    count,
    results,
    itemsPerResult = 1,
}: {
    functionName: string;
    name: string;
    received: unknown;
    count: number;
    results: string;
    itemsPerResult?: number;
}): void {
    // Negated, so a count that is NaN fails instead of passing.
    if (!(count <= maximumResultCount)) {
        throw rangeError({
            functionName,
            name,
            requirement: `small enough to build at most ${maximumResultCount} ${results}`,
            received,
        });
    }

    if (!(count * itemsPerResult <= maximumItemCount)) {
        throw rangeError({
            functionName,
            name,
            requirement: `small enough to build at most ${maximumItemCount} items in all ${results}`,
            received,
        });
    }
}

/**
 * Limits only the items, for a result of arrays whose count of arrays is not
 * itself a problem, such as sliding windows. It repeats the item check of
 * {@link assertResultCount} instead of being called from it, so the
 * combinatorics bundle does not grow.
 *
 * @param itemCount - The exact number of items across all the arrays the
 * call would build.
 * @param results - The plural noun for one array, such as `"windows"`.
 * @param received - The value of `name`, the argument that drives the count. The
 * error also shows the count, because several arguments can decide it.
 * @throws {@link RangeError} When the arrays would hold more than 10,000,000 items in all.
 */
export function assertItemCount({
    functionName,
    name,
    received,
    itemCount,
    results,
}: {
    functionName: string;
    name: string;
    received: unknown;
    itemCount: number;
    results: string;
}): void {
    if (itemCount > maximumItemCount) {
        throw rangeError({
            functionName,
            name,
            requirement: `small enough to build at most ${maximumItemCount} items in all ${results}, not ${itemCount}`,
            received,
        });
    }
}
