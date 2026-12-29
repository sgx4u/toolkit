import { parseHttpDate } from "@sgx4u/date-time";
import type { GetRetryAfterArgumentsType } from "./get-retry-after.type.js";

/**
 * Reads a `Retry-After` value as the milliseconds to wait.
 *
 * The value is a number of seconds or an HTTP date, read by `parseHttpDate`; a
 * date that has passed is `0`. Other text, such as a negative number or the
 * 31st of February, gives `undefined`. A long wait is returned as it is:
 * `setTimeout` holds at most 2147483647 ms, about 24.8 days, and fires at once
 * above that, so cap the wait you pass to it. Nothing throws.
 *
 * @example
 * getRetryAfter("120") // 120000
 * getRetryAfter({
 *     value: "Sun, 06 Nov 1994 08:49:37 GMT",
 *     now: Date.UTC(1994, 10, 6, 8, 49, 0),
 * }) // 37000
 * getRetryAfter("soon") // undefined
 * @see {@link getRateLimitReset} Also reads the rate-limit headers.
 */
export function getRetryAfter(
    input: string | GetRetryAfterArgumentsType,
): number | undefined {
    const value = typeof input === "string" ? input : input.value;
    const now = typeof input === "string" ? undefined : input.now;
    const text = value.trim();

    if (/^\d+(?:\.\d+)?$/.test(text)) {
        const milliseconds = Math.round(Number(text) * 1000);
        return Number.isFinite(milliseconds) ? milliseconds : undefined;
    }

    const date = parseHttpDate(text);
    if (date === undefined) return undefined;
    const wait = date.getTime() - (now ?? Date.now());

    return Number.isFinite(wait) ? Math.max(0, wait) : undefined;
}
