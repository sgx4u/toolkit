import type { ResultType } from "../types/result.type.js";

/**
 * Returns the value of a success, and throws the error of a failure.
 *
 * The error is thrown as it is, the same object.
 *
 * @throws {unknown} The `error` of a failure.
 *
 * @example
 * unwrap({ ok: true, value: 5 }) // 5
 *
 * @see {@link attempt}
 * @see {@link combineResults}
 */
export function unwrap<Value>(result: ResultType<Value, unknown>): Value {
    if (result.ok) return result.value;

    throw result.error;
}
