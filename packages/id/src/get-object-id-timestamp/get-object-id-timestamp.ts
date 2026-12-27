const objectIdPattern = /^[0-9a-f]{24}$/i;

/**
 * Reads the creation time of a MongoDB ObjectId.
 *
 * The time is kept in whole seconds. Either letter case is read. Text that is
 * not 24 hex digits gives `undefined`.
 *
 * @example
 * getObjectIdTimestamp("621537ee0000000000000000")?.toISOString() // "2022-02-22T19:22:22.000Z"
 * getObjectIdTimestamp("621537ee") // undefined
 * @see {@link createObjectId} Creates such an id.
 */
export function getObjectIdTimestamp(text: string): Date | undefined {
    if (!objectIdPattern.test(text)) return undefined;

    return new Date(Number.parseInt(text.slice(0, 8), 16) * 1000);
}
