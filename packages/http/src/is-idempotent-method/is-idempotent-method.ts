/** The methods RFC 9110 calls idempotent. */
const idempotentMethods = /* @__PURE__ */ new Set([
    "GET",
    "HEAD",
    "OPTIONS",
    "TRACE",
    "PUT",
    "DELETE",
]);

/**
 * Tells whether a request of this method may be sent again with the same
 * effect.
 *
 * `GET`, `HEAD`, `OPTIONS`, `TRACE`, `PUT` and `DELETE` are, as RFC 9110 says;
 * `POST` and `PATCH` are not. The case of the letters does not matter. Nothing
 * throws.
 *
 * @example
 * isIdempotentMethod("put") // true
 * isIdempotentMethod("POST") // false
 * @see {@link isRetryableStatus} Tells whether a status is worth a retry.
 */
export function isIdempotentMethod(method: string): boolean {
    return idempotentMethods.has(method.toUpperCase());
}
