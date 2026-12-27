/**
 * Says whether `key` is `__proto__`, which a path, merge, unflatten or zip skips. A key such as
 * `constructor` is ordinary data, because writes go to own properties only.
 */
export function isUnsafeKey(key: PropertyKey): boolean {
    return key === "__proto__";
}

/** Writes an own property, so a `__proto__` key is data and not the prototype. */
export function defineKey(
    target: object,
    key: PropertyKey,
    value: unknown,
): void {
    // Assigning is faster than defining, but an inherited name such as `__proto__` can be a setter
    // or read-only.
    if (!(key in target)) {
        (target as Record<PropertyKey, unknown>)[key] = value;
        return;
    }

    Object.defineProperty(target, key, {
        value,
        enumerable: true,
        writable: true,
        configurable: true,
    });
}
