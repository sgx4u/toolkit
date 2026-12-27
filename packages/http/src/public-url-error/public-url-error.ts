import { createErrorClass } from "@sgx4u/error";
import type { ErrorClassType } from "@sgx4u/error";
import type { PublicUrlErrorDetailsType } from "./public-url-error.type.js";

/**
 * The error for a URL or a response that is refused.
 *
 * Its `name` is `PublicUrlError`, its `code` is `PUBLIC_URL`, and its
 * `details.reason` says why. `details.hostname` is the host of the refused
 * URL, when it could be read. Neither the message nor the details hold the
 * resolved address, the credentials, the path or the query. Show an end user
 * one general message for every failure: the difference between a name that
 * does not exist and a `private-address` refusal reveals internal names. Use
 * `PublicUrlError.is` to recognise one.
 *
 * @example
 * const error = new PublicUrlError("The port is not allowed", {
 *     details: { reason: "port", hostname: "example.com" },
 * });
 * PublicUrlError.is(error) // true
 * error.code // "PUBLIC_URL"
 * @see {@link fetchPublicUrl} Fetches a URL and rejects with this error.
 */
export const PublicUrlError: ErrorClassType<PublicUrlErrorDetailsType> =
    /* @__PURE__ */ createErrorClass<PublicUrlErrorDetailsType>({
        name: "PublicUrlError",
        code: "PUBLIC_URL",
    });
