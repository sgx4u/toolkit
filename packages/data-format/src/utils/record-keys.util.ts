/**
 * Every own key of the records, in first-seen order.
 *
 * @example
 * listRecordKeys([{ a: 1 }, { b: 2, a: 3 }]) // ["a", "b"]
 */
export function listRecordKeys(records: readonly object[]): string[] {
    const keys = new Set<string>();
    for (const record of records) {
        for (const key of Object.keys(record)) keys.add(key);
    }

    return [...keys];
}

/**
 * Sets an own key of a plain object, `__proto__` included.
 *
 * @example
 * setOwnKey({}, "a", 1) // the object is now { a: 1 }
 */
export function setOwnKey<Value>(
    target: { [key: string]: Value },
    key: string,
    value: Value,
): void {
    if (key !== "__proto__") {
        target[key] = value;
        return;
    }

    Object.defineProperty(target, key, {
        value,
        writable: true,
        enumerable: true,
        configurable: true,
    });
}
