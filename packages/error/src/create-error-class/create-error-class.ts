import { isErrorValue, readProperty } from "../utils/value.util.js";
import type {
    CreateErrorClassArgumentsType,
    ErrorClassType,
} from "./create-error-class.type.js";

/**
 * Creates an error class with a fixed `name` and `code` and typed `details`.
 *
 * The class extends `Error` and is built with a message, an optional `cause`,
 * and `details`, which are required when their type does not allow `undefined`.
 * Its `is` guard answers `true` for any error with the same name and code, so
 * it also knows an error from another copy of the code, from another realm, or
 * rebuilt by `deserializeError`. Two classes with the same name and code are
 * therefore one to it. `is` does not check the details.
 *
 * The code is part of the type, so that `is` tells apart several classes in one
 * union. TypeScript reads it from `code` only when no type is named: with typed
 * details, name the code after them.
 *
 * @example
 * const NotFoundError = createErrorClass<{ id: string }>({
 *     name: "NotFoundError",
 *     code: "NOT_FOUND",
 * });
 * const error = new NotFoundError("No such user", { details: { id: "7" } });
 * String(error) // "NotFoundError: No such user"
 * NotFoundError.is(error) // true
 *
 * @example
 * const ConflictError = createErrorClass<{ id: string }, "CONFLICT">({
 *     name: "ConflictError",
 *     code: "CONFLICT",
 * });
 * new ConflictError("Taken", { details: { id: "7" } }).code // "CONFLICT"
 *
 * @see {@link findCause}
 * @see {@link serializeError}
 */
export function createErrorClass<
    Details = undefined,
    const Code extends string = string,
>({
    name,
    code,
}: CreateErrorClassArgumentsType<Code>): ErrorClassType<Details, Code> {
    /** The class that is returned, before its `name` is set. */
    class CustomError extends Error {
        readonly code = code;
        readonly details: unknown;

        /** Creates an error, with a `cause` only when one is given. */
        constructor(
            message: string,
            options?: { cause?: unknown; details?: unknown },
        ) {
            super(message, options);
            this.details = options?.details;
        }

        /** Tells an error of this class by its name and code. */
        static is(value: unknown): boolean {
            return (
                isErrorValue(value) &&
                readProperty(value, "name") === name &&
                readProperty(value, "code") === code
            );
        }
    }
    // On the prototype, so that the stack of an error starts with the name.
    Object.defineProperty(CustomError.prototype, "name", {
        value: name,
        writable: true,
        configurable: true,
    });
    Object.defineProperty(CustomError, "name", { value: name });

    return CustomError as unknown as ErrorClassType<Details, Code>;
}
