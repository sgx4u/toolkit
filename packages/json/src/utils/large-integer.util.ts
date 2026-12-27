/**
 * A `JSON.parse` reviver that returns a `bigint` for an integer beyond the safe
 * range, read from its own digits, and any other value as it is. It needs an
 * engine that passes the source text of a value to a reviver.
 */
export function reviveLargeInteger(
    _key: string,
    value: unknown,
    context?: { source?: string },
): unknown {
    if (typeof value !== "number" || Number.isSafeInteger(value)) return value;

    const source = context?.source;

    return source !== undefined && /^-?\d+$/.test(source)
        ? BigInt(source)
        : value;
}
