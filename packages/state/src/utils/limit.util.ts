/**
 * Throws a `RangeError` unless `value` is a positive integer or `Infinity`.
 */
export function assertLimit({
    functionName,
    argument,
    value,
}: {
    functionName: string;
    argument: string;
    value: number;
}): void {
    if (value === Infinity || (Number.isInteger(value) && value > 0)) return;

    throw new RangeError(
        `${functionName}: ${argument} must be a positive integer or Infinity, received ${value}`,
    );
}
