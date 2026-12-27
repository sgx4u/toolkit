/**
 * How many integers lie from `lower` to `upper`, or `undefined` when the bounds
 * are not integers in order, or too far apart to count.
 */
export function countIntegers(
    lower: number,
    upper: number,
): number | undefined {
    const span = upper - lower + 1;
    const counted =
        Number.isSafeInteger(lower) &&
        Number.isSafeInteger(upper) &&
        Number.isSafeInteger(span) &&
        span > 0;

    return counted ? span : undefined;
}
