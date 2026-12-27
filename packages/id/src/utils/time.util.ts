/**
 * Reads the clock as whole milliseconds since 1970.
 *
 * @throws {RangeError} When the time is not from `minimum` to `maximum`.
 * @example
 * readTime({
 *     now: () => 1000.5,
 *     minimum: 0,
 *     maximum: 2000,
 *     functionName: "createUlid",
 * }) // 1000
 */
export function readTime({
    functionName,
    maximum,
    minimum,
    now = Date.now,
}: {
    functionName: string;
    maximum: number;
    minimum: number;
    now?: (() => number) | undefined;
}): number {
    const read = now();
    const time = Math.floor(read);
    if (!(time >= minimum && time <= maximum)) {
        throw new RangeError(
            `${functionName}: now must be a time from ${minimum} to ${maximum} milliseconds, received ${read}`,
        );
    }

    return time;
}
