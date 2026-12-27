import { createErrorClass } from "@sgx4u/error";
import type { ErrorClassType } from "@sgx4u/error";
import type { MultipartErrorDetailsType } from "./multipart-error.type.js";

/**
 * The error for an upload that cannot be read: a body that is too large, of
 * another content type, badly formed or cut off.
 *
 * Its `name` is `MultipartError`, its `code` is `MULTIPART`, and its
 * `details.reason` says which of these happened. A server can answer 413 for
 * `too-large`, 415 for `content-type`, and 400 for `malformed` and
 * `incomplete`. The messages of `readMultipart` hold no text from the body.
 * Use `MultipartError.is` to recognise one.
 *
 * @example
 * const error = new MultipartError("The body ended too soon", {
 *     details: { reason: "incomplete" },
 * });
 * MultipartError.is(error) // true
 * error.code // "MULTIPART"
 * @see {@link readMultipart} Rejects with it.
 */
export const MultipartError: ErrorClassType<MultipartErrorDetailsType> =
    /* @__PURE__ */ createErrorClass<MultipartErrorDetailsType>({
        name: "MultipartError",
        code: "MULTIPART",
    });
