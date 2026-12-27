import { toError } from "../to-error/to-error.js";
import type { ErrorConstructorType } from "../types/error-class.type.js";
import type { ResultType } from "../types/result.type.js";
import { toFailure } from "../utils/failure.util.js";
import type { AttemptArgumentsType } from "./attempt.type.js";

/**
 * Runs a function and returns what it gave, or what it threw, as a result
 * instead of throwing.
 *
 * With a bare function every thrown value is caught and turned into an `Error`,
 * as `toError` does. With `errorClasses` only those errors are caught, the
 * error is the thrown object itself, and everything else is thrown on, so that
 * a bug such as a `TypeError` is not taken for an expected failure. For a
 * function that returns a promise use `attemptAsync`: a rejection is not
 * caught here.
 *
 * @throws {unknown} What `run` threw, when it is of none of `errorClasses`.
 *
 * @example
 * attempt(() => JSON.parse('{"id":1}')) // { ok: true, value: { id: 1 } }
 *
 * @example
 * const result = attempt({
 *     run: () => JSON.parse("{"),
 *     errorClasses: [SyntaxError],
 * });
 * result.ok // false
 *
 * @see {@link attemptAsync}
 * @see {@link unwrap}
 */
export function attempt<Value>(run: () => Value): ResultType<Value>;
export function attempt<Value, ErrorClass extends ErrorConstructorType>(
    input: AttemptArgumentsType<Value, ErrorClass>,
): ResultType<Value, InstanceType<ErrorClass>>;
export function attempt<Value>(
    input: (() => Value) | AttemptArgumentsType<Value>,
): ResultType<Value> {
    const run = typeof input === "function" ? input : input.run;
    try {
        return { ok: true, value: run() };
    } catch (thrown) {
        return typeof input === "function"
            ? { ok: false, error: toError(thrown) }
            : toFailure(thrown, input.errorClasses);
    }
}
