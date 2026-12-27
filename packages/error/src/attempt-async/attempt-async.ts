import { toError } from "../to-error/to-error.js";
import type { ErrorConstructorType } from "../types/error-class.type.js";
import type { ResultType } from "../types/result.type.js";
import { toFailure } from "../utils/failure.util.js";
import type { AttemptAsyncArgumentsType } from "./attempt-async.type.js";

/**
 * Waits for a promise, or for an async function, and resolves with its value
 * or its error as a result instead of rejecting.
 *
 * A function may also be a plain one: what it throws is caught too. With a
 * bare promise or function every failure is caught and turned into an `Error`,
 * as `toError` does. With `errorClasses` only those errors are caught, the
 * error is the thrown object itself, and everything else rejects the returned
 * promise.
 *
 * @throws {unknown} Rejects with what failed, when it is of none of
 * `errorClasses`.
 *
 * @example
 * await attemptAsync(Promise.resolve(1)) // { ok: true, value: 1 }
 *
 * @example
 * const result = await attemptAsync(async () => {
 *     throw new Error("Offline");
 * });
 * result.ok // false
 *
 * @see {@link attempt}
 * @see {@link combineResults}
 */
export function attemptAsync<Value>(
    run: PromiseLike<Value> | (() => Value | PromiseLike<Value>),
): Promise<ResultType<Value>>;
export function attemptAsync<Value, ErrorClass extends ErrorConstructorType>(
    input: AttemptAsyncArgumentsType<Value, ErrorClass>,
): Promise<ResultType<Value, InstanceType<ErrorClass>>>;
export async function attemptAsync<Value>(
    input:
        | PromiseLike<Value>
        | (() => Value | PromiseLike<Value>)
        | AttemptAsyncArgumentsType<Value>,
): Promise<ResultType<Value>> {
    const isBare = typeof input === "function" || "then" in input;
    const run = isBare ? input : input.run;
    try {
        return {
            ok: true,
            value: await (typeof run === "function" ? run() : run),
        };
    } catch (thrown) {
        return isBare
            ? { ok: false, error: toError(thrown) }
            : toFailure(thrown, input.errorClasses);
    }
}
