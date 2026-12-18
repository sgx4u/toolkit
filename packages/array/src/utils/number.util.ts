type NumberCheckType = {
    /** The public function that received the value. */
    functionName: string;
    /** The argument name, as the caller wrote it. */
    name: string;
    /** The value to check. */
    value: number;
};

/**
 * Checks that a count, size or step is a whole number of at least 1.
 *
 * @throws {@link RangeError} When `value` is not an integer of at least 1.
 */
export function assertPositiveInteger(check: NumberCheckType): void {
    if (!Number.isInteger(check.value) || check.value < 1) {
        throw numberError(check, "a positive integer");
    }
}

/**
 * Checks that a count or index is a whole number of at least 0.
 *
 * @throws {@link RangeError} When `value` is not an integer of at least 0.
 */
export function assertNonNegativeInteger(check: NumberCheckType): void {
    if (!Number.isInteger(check.value) || check.value < 0) {
        throw numberError(check, "a non-negative integer");
    }
}

/**
 * Checks that a value is a whole number, negative ones included.
 *
 * @throws {@link RangeError} When `value` is not an integer.
 */
export function assertInteger(check: NumberCheckType): void {
    if (!Number.isInteger(check.value)) {
        throw numberError(check, "an integer");
    }
}

/**
 * Builds the error every number check throws, such as
 * `chunk: size must be a positive integer, received 0`.
 */
export function numberError(
    { functionName, name, value }: NumberCheckType,
    requirement: string,
): RangeError {
    return new RangeError(
        `${functionName}: ${name} must be ${requirement}, received ${value}`,
    );
}
