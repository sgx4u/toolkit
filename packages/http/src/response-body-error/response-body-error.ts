import { createErrorClass } from "@sgx4u/error";
import type { ErrorClassType } from "@sgx4u/error";
import type { ResponseBodyErrorDetailsType } from "./response-body-error.type.js";

/**
 * The error for a body that cannot be used: it is larger than the limit, or
 * it was asked for as JSON and is not.
 *
 * Its `name` is `ResponseBodyError`, its `code` is `RESPONSE_BODY`, and its
 * `details.reason` says which of the two happened. The body is not part of the
 * message. Use `ResponseBodyError.is` to recognise one.
 *
 * @example
 * const error = new ResponseBodyError("The body is larger than 2 bytes", {
 *     details: { reason: "too-large", maximumSize: 2 },
 * });
 * ResponseBodyError.is(error) // true
 * error.code // "RESPONSE_BODY"
 * @see {@link readBodyBytes} Reads a body up to a size.
 */
export const ResponseBodyError: ErrorClassType<ResponseBodyErrorDetailsType> =
    /* @__PURE__ */ createErrorClass<ResponseBodyErrorDetailsType>({
        name: "ResponseBodyError",
        code: "RESPONSE_BODY",
    });
