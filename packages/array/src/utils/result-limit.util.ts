/**
 * The most results a function may build from a count the caller passes, such as
 * a range length, a repeat count, or a number of combinations.
 */
export const maximumResultCount = 1_000_000;

/**
 * Stops a call that would build more than {@link maximumResultCount} results,
 * before it builds any.
 *
 * @throws {@link RangeError} When `count` is above the limit or is `NaN`.
 * @decision The check is a negated `<=`, so a `NaN` count throws instead of passing.
 */
export function assertResultCount({
    functionName,
    count,
}: {
    functionName: string;
    count: number;
}): void {
    if (!(count <= maximumResultCount)) {
        throw new RangeError(
            `${functionName}: the call would create more than ${maximumResultCount} items`,
        );
    }
}
