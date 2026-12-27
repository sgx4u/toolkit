/** An RFC 9562 UUID of a version that holds a time. */
const timedUuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[167][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Milliseconds from 15 October 1582 to 1 January 1970. */
const gregorianOffset = 12_219_292_800_000;

/**
 * Reads the creation time of a version 1, 6 or 7 UUID.
 *
 * The result is a `Date`, cut to whole milliseconds. Every other version has
 * no time and gives `undefined`, as does text that is not an RFC 9562 UUID in
 * the 8-4-4-4-12 form. Either letter case is read.
 *
 * @example
 * getUuidTimestamp("017f22e2-79b0-7cc3-98c4-dc0c0c07398f")?.toISOString() // "2022-02-22T19:22:22.000Z"
 * getUuidTimestamp("2ed6657d-e927-568b-95e1-2665a8aea6a2") // undefined
 * @see {@link createUuidV7} Creates a UUID with a time.
 * @see {@link getUlidTimestamp} The same for a ULID.
 */
export function getUuidTimestamp(text: string): Date | undefined {
    if (!timedUuidPattern.test(text)) return undefined;

    const [first, second, third] = text.split("-") as [string, string, string];
    const version = third.charAt(0);
    if (version === "7") {
        return new Date(Number.parseInt(first + second, 16));
    }

    const rest = third.slice(1);
    // Version 6 is in time order; version 1 stores the low part first.
    const steps = BigInt(
        version === "6"
            ? `0x${first}${second}${rest}`
            : `0x${rest}${second}${first}`,
    );

    // A step is 100 nanoseconds.
    return new Date(Number(steps / 10_000n) - gregorianOffset);
}
