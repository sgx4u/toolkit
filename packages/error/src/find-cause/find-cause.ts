import { isErrorValue } from "../utils/value.util.js";
import { getErrorCauses } from "../get-error-causes/get-error-causes.js";
import type { ErrorConstructorType } from "../types/error-class.type.js";
import type {
    FindCauseArgumentsType,
    FindCauseMatchType,
} from "./find-cause.type.js";

/**
 * Returns the first error in a cause chain that is of a class or passes a
 * test, such as the database error under the error of an ORM.
 *
 * The error itself is looked at first, then its causes, as `getErrorCauses`
 * lists them. No match gives `undefined`. A class must be `Error` or extend
 * it, in the same realm; any other function is called as the test.
 *
 * @throws {unknown} What a `match` test throws.
 *
 * @example
 * const error = new Error("Query failed", { cause: new TypeError("bad id") });
 * findCause({ error, match: TypeError })?.message // "bad id"
 *
 * @example
 * const driver = Object.assign(new Error("duplicate key"), { code: "23505" });
 * const failed = new Error("Query failed", { cause: driver });
 * findCause({
 *     error: failed,
 *     match: (cause) => isErrorWithCode(cause) && cause.code === "23505",
 * });
 * // driver
 *
 * @see {@link getErrorCauses}
 * @see {@link isErrorWithCode}
 */
export function findCause<Match = unknown>(
    input: FindCauseArgumentsType<FindCauseMatchType<Match>>,
): Match | undefined;
export function findCause<ErrorClass extends ErrorConstructorType>(
    input: FindCauseArgumentsType<ErrorClass>,
): InstanceType<ErrorClass> | undefined;
export function findCause({ error, match }: FindCauseArgumentsType): unknown {
    const test = toTest(match);

    // `find` also passes the index, which a second parameter would receive.
    return getErrorCauses(error).find((cause) => test(cause));
}

/** Turns a class or a test into a test. */
function toTest(
    match: FindCauseArgumentsType["match"],
): (cause: unknown) => boolean {
    const prototype = (match as { prototype?: unknown }).prototype;
    if (match === Error || prototype instanceof Error) {
        const ErrorClass = match as ErrorConstructor;
        // `instanceof` throws on a revoked proxy, which is no error.
        return (cause) => isErrorValue(cause) && cause instanceof ErrorClass;
    }

    return match as (cause: unknown) => boolean;
}
