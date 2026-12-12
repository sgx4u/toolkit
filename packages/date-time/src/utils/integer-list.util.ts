/**
 * Whether `value` is a non-empty array of integers in range.
 *
 * A hole in a sparse array is not an integer. Zero is left out of a list that also allows negative values, because
 * such a list counts from the end and has no zeroth item.
 */
export function isIntegerList({
    value,
    minimum,
    maximum,
}: {
    value: unknown;
    minimum: number;
    maximum: number;
}): boolean {
    return (
        Array.isArray(value) &&
        value.length > 0 &&
        Array.from(value).every(
            (item) =>
                Number.isInteger(item) &&
                item >= minimum &&
                item <= maximum &&
                (item !== 0 || minimum >= 0),
        )
    );
}

/** @returns The integers from `minimum` through `maximum`. */
export function rangeOf(minimum: number, maximum: number): number[] {
    return Array.from(
        { length: maximum - minimum + 1 },
        (_, offset) => minimum + offset,
    );
}
