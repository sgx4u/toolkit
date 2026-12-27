/**
 * Returns a value that is not `null` or `undefined`, and throws otherwise, so
 * that a missing value can be refused inside an expression.
 *
 * `0`, `""`, `false` and `NaN` are values and are returned.
 *
 * @throws {Error} With `message`, when `value` is `null` or `undefined`.
 *
 * @example
 * const users = new Map([[1, "Ann"]]);
 * ensure(users.get(1), "No such user") // "Ann"
 *
 * @see {@link invariant}
 */
export function ensure<Value>(
    value: Value,
    message: string,
): NonNullable<Value> {
    if (value === null || value === undefined) throw new Error(message);

    return value;
}
