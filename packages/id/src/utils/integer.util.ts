/**
 * Returns `value` when it is a whole number from `minimum` to `maximum`.
 *
 * @throws {RangeError} When it is not.
 * @example
 * readInteger({
 *     value: 6,
 *     name: "length",
 *     minimum: 1,
 *     maximum: 10,
 *     functionName: "createNanoId",
 * }) // 6
 */
export function readInteger({
    functionName,
    maximum,
    minimum,
    name,
    value,
}: {
    functionName: string;
    maximum: number;
    minimum: number;
    name: string;
    value: number;
}): number {
    if (!Number.isInteger(value) || value < minimum || value > maximum) {
        throw new RangeError(
            `${functionName}: ${name} must be a whole number from ${minimum} to ${maximum}, received ${value}`,
        );
    }

    return value;
}
