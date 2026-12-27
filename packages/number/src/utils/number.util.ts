type NumberCheckType = {
    /** The public function that received the value. */
    functionName: string;
    /** The argument name, as the caller wrote it. */
    name: string;
    /** The value to check. */
    value: number;
};

/**
 * Builds the error every number check throws, such as
 * `binItems: binCount must be a positive integer, received 0`.
 */
export function numberError(
    { functionName, name, value }: NumberCheckType,
    requirement: string,
): RangeError {
    return new RangeError(
        `${functionName}: ${name} must be ${requirement}, received ${value}`,
    );
}

/** `value`, or `undefined` when it is `NaN` or infinite. */
export function toFinite(value: number): number | undefined {
    return Number.isFinite(value) ? value : undefined;
}
