/**
 * Throws an `Error` with the message when a condition is not true, and narrows
 * the type for the code after it when it is.
 *
 * Any falsy value fails: `false`, `0`, `""`, `null`, `undefined` and `NaN`. Use
 * `ensure` for a value where `0` or `""` is fine.
 *
 * @throws {Error} With `message`, when `condition` is falsy.
 *
 * @example
 * const port: number | undefined = 8080;
 * invariant(port !== undefined, "PORT is not set");
 * port.toFixed(0) // "8080"
 *
 * @see {@link ensure}
 * @see {@link assertNever}
 */
export function invariant(
    condition: unknown,
    message: string,
): asserts condition {
    if (!condition) throw new Error(message);
}
