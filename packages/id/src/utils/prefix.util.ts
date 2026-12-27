/**
 * Refuses a prefix no id can have.
 *
 * @throws {RangeError} When {@link isIdPrefix} is false for it.
 * @example
 * assertIdPrefix({ prefix: "user", functionName: "createPrefixedId" })
 */
export function assertIdPrefix({
    functionName,
    prefix,
}: {
    functionName: string;
    prefix: string;
}): void {
    if (!isIdPrefix(prefix)) {
        throw new RangeError(
            `${functionName}: prefix must be letters and digits with single underscores between them, received ${JSON.stringify(prefix.slice(0, 80))}`,
        );
    }
}

/**
 * Reports whether text can be the prefix of an id: letters and digits, with
 * single underscores between them.
 *
 * @example
 * isIdPrefix("order_item") // true
 * isIdPrefix("order_") // false
 */
export function isIdPrefix(text: string): boolean {
    return (
        /^[0-9A-Za-z_]+$/.test(text) &&
        !text.startsWith("_") &&
        !text.endsWith("_") &&
        !text.includes("__")
    );
}
