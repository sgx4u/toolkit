/** Which argument of which function is checked, and the value it got. */
type CheckedArgumentType = {
    functionName: string;
    name: string;
    value: number;
};

/**
 * Checks a size that must be a positive integer or `Infinity`.
 *
 * @throws {@link RangeError} When it is not.
 */
export function assertCount(argument: CheckedArgumentType): void {
    const { value } = argument;
    if (value === Number.POSITIVE_INFINITY) return;
    if (Number.isInteger(value) && value > 0) return;

    fail(argument, "a positive integer or Infinity");
}

/**
 * Checks an amount that must be above 0, `Infinity` included.
 *
 * @throws {@link RangeError} When it is not.
 */
export function assertPositive(argument: CheckedArgumentType): void {
    if (argument.value > 0) return;

    fail(argument, "above 0");
}

/**
 * Checks a number that may have any sign but must not be `NaN`.
 *
 * @throws {@link RangeError} When it is `NaN`.
 */
export function assertNumber(argument: CheckedArgumentType): void {
    if (!Number.isNaN(argument.value)) return;

    fail(argument, "a number");
}

/**
 * Checks a time in milliseconds that must be at least `minimum`.
 *
 * @throws {@link RangeError} When it is below that or `NaN`.
 */
export function assertWait(argument: CheckedArgumentType, minimum = 0): void {
    if (argument.value >= minimum) return;

    fail(argument, `${minimum} or more`);
}

/** Throws the error every check of this package uses. */
function fail(
    { functionName, name, value }: CheckedArgumentType,
    requirement: string,
): never {
    throw new RangeError(
        `${functionName}: ${name} must be ${requirement}, received ${value}`,
    );
}
