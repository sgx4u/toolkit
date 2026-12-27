/**
 * Throws a `RangeError` for a duration or a size that is not above 0, `NaN`
 * included. `Infinity` is accepted.
 */
export function assertPositive({
    functionName,
    name,
    value,
}: {
    /** The export the caller used, named in the error. */
    functionName: string;
    /** The argument, named in the error. */
    name: string;
    value: number;
}): void {
    if (value > 0) return;

    throw new RangeError(
        `${functionName}: ${name} must be a number above 0, received ${value}`,
    );
}

/**
 * Throws a `RangeError` for a duration or a size below 0, `NaN` included.
 * `Infinity` is accepted.
 */
export function assertNotNegative({
    functionName,
    name,
    value,
}: {
    /** The export the caller used, named in the error. */
    functionName: string;
    /** The argument, named in the error. */
    name: string;
    value: number;
}): void {
    if (value >= 0) return;

    throw new RangeError(
        `${functionName}: ${name} must be 0 or more, received ${value}`,
    );
}

/**
 * Throws a `RangeError` for a count that is not a whole number of at least
 * `minimum`. `Infinity` is accepted.
 */
export function assertCount({
    functionName,
    name,
    value,
    minimum,
}: {
    /** The export the caller used, named in the error. */
    functionName: string;
    /** The argument, named in the error. */
    name: string;
    value: number;
    minimum: number;
}): void {
    if (value === Number.POSITIVE_INFINITY) return;
    if (Number.isInteger(value) && value >= minimum) return;

    throw new RangeError(
        `${functionName}: ${name} must be a whole number of ${minimum} or more, received ${value}`,
    );
}
