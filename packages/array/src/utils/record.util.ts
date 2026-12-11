/**
 * Sets an own enumerable property on `target`.
 *
 * On an ordinary object, bracket assignment uses the inherited `__proto__`
 * setter. That setter replaces the prototype and does not store the key. A
 * null-prototype record has no such setter, but the define path is harmless
 * there.
 */
export function assignOwnProperty({
    target,
    key,
    value,
}: {
    target: object;
    key: string;
    value: unknown;
}): void {
    if (key === "__proto__") {
        Object.defineProperty(target, key, {
            value,
            writable: true,
            enumerable: true,
            configurable: true,
        });
        return;
    }

    (target as Record<string, unknown>)[key] = value;
}

/**
 * Text used as a record key.
 *
 * `String` gives a symbol its description text, such as `"Symbol(id)"`,
 * instead of throwing as template literals do.
 *
 * @returns `String(key)`.
 */
export function stringKey(key: unknown): string {
    return String(key);
}
