/** What one argument check needs. */
type AssertArgumentType = {
    isValid: boolean;
    functionName: string;
    argument: string;
    /** What follows "must be" in the message. */
    requirement: string;
    value: unknown;
};

/**
 * Throws the package's error for an argument out of range.
 *
 * @throws `RangeError` when `isValid` is `false`.
 */
export function assertArgument({
    isValid,
    functionName,
    argument,
    requirement,
    value,
}: AssertArgumentType): void {
    if (isValid) return;
    throw new RangeError(
        `${functionName}: ${argument} must be ${requirement}, received ${String(value)}`,
    );
}
