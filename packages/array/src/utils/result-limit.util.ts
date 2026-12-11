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
 * @param count - The exact number of results the call would build.
 * @param results - The plural noun for one result, such as `"subsets"`.
 * @param received - The argument that decides the count, shown in the error.
 * @throws {@link RangeError} When `count` is more than {@link maximumResultCount}.
 */
export function assertResultCount({
    functionName,
    name,
    received,
    count,
    results,
}: {
    functionName: string;
    name: string;
    received: unknown;
    count: number;
    results: string;
}): void {
    if (count <= maximumResultCount) return;

    throw rangeError({
        functionName,
        name,
        requirement: `small enough to build at most ${maximumResultCount} ${results}`,
        received,
    });
}
