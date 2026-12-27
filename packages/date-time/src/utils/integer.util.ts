/**
 * A finite integer, or `undefined` when `value` is not one.
 */
export function readInteger(value: number): number | undefined {
    return Number.isInteger(value) ? value : undefined;
}

/**
 * A finite integer inside `[minimum, maximum]`, or `undefined` when it is not.
 */
export function readIntegerInRange({
    value,
    minimum,
    maximum,
}: {
    value: number;
    minimum: number;
    maximum: number;
}): number | undefined {
    return Number.isInteger(value) && value >= minimum && value <= maximum
        ? value
        : undefined;
}
