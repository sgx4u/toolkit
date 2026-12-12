import { parseHttpDate } from "@sgx4u/date-time";
import { millisecondsPerSecond } from "../constants/retry-defaults.constants.js";
import { readHeaders } from "./header-source.util.js";
import { parseDecimal } from "./parse-decimal.util.js";

export type RetryAfterReadType = {
    /** Milliseconds to wait. Never negative. */
    delay: number;
    /** Which header produced `delay`. */
    source: "retry-after-ms" | "retry-after";
};

/**
 * Reads `retry-after-ms` or `Retry-After` from a header source.
 *
 * `retry-after-ms` is milliseconds and wins when it parses. `Retry-After`
 * is delta-seconds or an HTTP date. A negative number or a date in the
 * past is 0. Malformed text returns `undefined`. A string source is the
 * `Retry-After` value itself, not `retry-after-ms`.
 */
export function readRetryAfter({
    source,
    now,
}: {
    source: Response | Headers | string | null | undefined;
    now: number;
}): RetryAfterReadType | undefined {
    if (source == null) return undefined;

    if (typeof source === "string") {
        const delay = retryAfterTextToMilliseconds({ value: source, now });
        if (delay === undefined) return undefined;
        return { delay, source: "retry-after" };
    }

    const headers = readHeaders(source);
    if (headers === undefined) return undefined;

    const millisecondsHeader = headers.get("retry-after-ms");
    if (millisecondsHeader !== null) {
        const milliseconds = millisecondsHeaderToDelay(millisecondsHeader);
        if (milliseconds !== undefined) {
            return { delay: milliseconds, source: "retry-after-ms" };
        }
    }

    const retryAfter = headers.get("retry-after");
    if (retryAfter === null) return undefined;

    const delay = retryAfterTextToMilliseconds({ value: retryAfter, now });
    if (delay === undefined) return undefined;
    return { delay, source: "retry-after" };
}

function millisecondsHeaderToDelay(value: string): number | undefined {
    const parsed = parseDecimal(value);
    if (parsed === undefined) return undefined;

    return Math.max(0, Math.round(parsed));
}

function retryAfterTextToMilliseconds({
    value,
    now,
}: {
    value: string;
    now: number;
}): number | undefined {
    const trimmed = value.trim();
    if (trimmed.length === 0) return undefined;

    const seconds = parseDecimal(trimmed);
    if (seconds !== undefined) {
        return Math.max(0, Math.round(seconds * millisecondsPerSecond));
    }

    const date = parseHttpDate(trimmed);
    if (date === undefined) return undefined;

    return Math.max(0, date.getTime() - now);
}
