import type { ErrorConstructorType } from "../types/error-class.type.js";
import type { FailureType } from "../types/result.type.js";
import { isErrorValue } from "./value.util.js";

/**
 * A failure that holds the thrown value, which is thrown on when it is of none
 * of the classes.
 *
 * @throws {unknown} The thrown value, when no class matches it.
 *
 * @example
 * toFailure(new SyntaxError("x"), [SyntaxError]).ok // false
 */
export function toFailure(
    thrown: unknown,
    errorClasses: readonly ErrorConstructorType[],
): FailureType {
    // `instanceof` throws on a revoked proxy, which is no error.
    if (
        isErrorValue(thrown) &&
        errorClasses.some((ErrorClass) => thrown instanceof ErrorClass)
    ) {
        return { ok: false, error: thrown };
    }

    throw thrown;
}
