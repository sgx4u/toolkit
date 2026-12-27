const retryableStatuses: ReadonlySet<number> = /* @__PURE__ */ new Set([
    408, 425, 429, 500, 502, 503, 504, 529,
]);

/**
 * Reports whether a request that got this HTTP status is worth sending again.
 *
 * The statuses are 408 (request timeout), 425 (too early), 429 (too many
 * requests), 500, 502, 503, 504 and 529 (overloaded). Every other value,
 * `NaN` included, gives `false`. Whether a request is safe to repeat depends
 * on its method, which this function does not know.
 *
 * @example
 * isRetryableStatus(429) // true
 * isRetryableStatus(404) // false
 * @see {@link getRateLimitReset} Reads how long to wait.
 */
export function isRetryableStatus(status: number): boolean {
    return retryableStatuses.has(status);
}
