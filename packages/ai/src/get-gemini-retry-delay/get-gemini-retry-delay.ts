import { readErrorBody } from "../utils/error-body.util.js";
import { isDailyQuota } from "../utils/gemini-quota.util.js";

type DetailType = {
    "@type"?: unknown;
    retryDelay?: unknown;
};

const retryInfo = "type.googleapis.com/google.rpc.RetryInfo";

/**
 * Reads how long a Gemini error asks to wait, in milliseconds.
 *
 * Gemini sends no rate limit headers; the delay is the `retryDelay` of a
 * `RetryInfo` detail, such as `"14s"`, in the error body. The argument is
 * the parsed body, its JSON text, the array a streamed request gives, or the
 * `ApiError` of `@google/genai`, whose `message` holds that text. A
 * `QuotaFailure` of a daily quota gives `undefined`, since a short wait does
 * not help. A value without a readable delay gives `undefined`. Nothing
 * throws and no input is mutated.
 *
 * @example
 * getGeminiRetryDelay({
 *     error: {
 *         details: [
 *             { "@type": "type.googleapis.com/google.rpc.RetryInfo", retryDelay: "14s" },
 *         ],
 *     },
 * }) // 14000
 * getGeminiRetryDelay({}) // undefined
 * @see {@link parseLlmError} Says what kind of error it is.
 */
export function getGeminiRetryDelay(error: unknown): number | undefined {
    const details = readErrorBody(error)?.error["details"];
    if (!Array.isArray(details) || isDailyQuota(details)) return undefined;

    let delay: number | undefined;
    for (const detail of details as (DetailType | null)[]) {
        if (detail?.["@type"] === retryInfo) {
            delay = readSeconds(detail.retryDelay) ?? delay;
        }
    }

    return delay;
}

/** Reads a protobuf duration such as `"14.5s"` as whole milliseconds. */
function readSeconds(value: unknown): number | undefined {
    if (typeof value !== "string" || !/^\d+(\.\d+)?s$/.test(value)) {
        return undefined;
    }

    return Math.round(Number(value.slice(0, -1)) * 1000);
}
