import { getRetryAfter } from "../get-retry-after/get-retry-after.js";
import { createHeaderReader } from "../utils/header-source.util.js";
import type { GetRateLimitResetArgumentsType } from "./get-rate-limit-reset.type.js";

/** Reset headers of OpenAI and Groq: durations such as `6m0s`. */
const durationHeaders = [
    "x-ratelimit-reset-requests",
    "x-ratelimit-reset-tokens",
    "x-ratelimit-reset-project-tokens",
];

/** Reset headers of Anthropic: RFC 3339 times. */
const timeHeaders = [
    "anthropic-ratelimit-requests-reset",
    "anthropic-ratelimit-tokens-reset",
    "anthropic-ratelimit-input-tokens-reset",
    "anthropic-ratelimit-output-tokens-reset",
];

const unitMilliseconds: Record<string, number> = {
    ms: 1,
    s: 1000,
    m: 60_000,
    h: 3_600_000,
};

/**
 * Returns the milliseconds the rate-limit headers of a response ask to wait.
 *
 * It reads `retry-after-ms`, `Retry-After`, the `x-ratelimit-reset-*`
 * durations of OpenAI and Groq, the `anthropic-ratelimit-*-reset` times,
 * `x-ratelimit-reset-after` (Discord, seconds), and the IETF `RateLimit` and
 * `RateLimit-Policy` headers whose quota is used up, also in the earlier
 * form `limit=100, remaining=0, reset=30`. When the matching `-remaining`
 * header is `0`, it reads `x-ratelimit-reset`, `x-rate-limit-reset` and
 * `ratelimit-reset`; their size tells their form: from 1000000000000 it is a
 * time in epoch milliseconds, from 1000000000 a time in epoch seconds, and
 * below that seconds to wait. A reset of a quota with calls left is ignored.
 * The longest wait wins, and a moment that has passed is `0`. With no header
 * it can read, it gives `undefined`. A long wait is returned as it is, also
 * one above the 2147483647 ms that `setTimeout` holds, so cap the wait you
 * pass to it. Nothing throws and nothing is mutated.
 *
 * @example
 * getRateLimitReset({ headers: { "retry-after": "2" } }) // 2000
 * getRateLimitReset({
 *     headers: new Headers({
 *         "x-ratelimit-reset-requests": "1s",
 *         "x-ratelimit-reset-tokens": "6m0s",
 *     }),
 * }) // 360000
 * getRateLimitReset({ headers: { "ratelimit-remaining": "0", "ratelimit-reset": "30" } }) // 30000
 * getRateLimitReset({ headers: {} }) // undefined
 * @see {@link getRetryAfter} Reads one `Retry-After` value.
 * @see {@link isRetryableStatus} Tells whether a status is worth a retry.
 */
export function getRateLimitReset({
    headers,
    now = Date.now(),
}: GetRateLimitResetArgumentsType): number | undefined {
    const read = createHeaderReader(headers);
    const waits = [
        readNumber(read("retry-after-ms")),
        readRetryAfter(read("retry-after"), now),
        ...durationHeaders.map((name) =>
            hasQuotaLeft(read, name) ? undefined : readDuration(read(name)),
        ),
        ...timeHeaders.map((name) =>
            hasQuotaLeft(read, name) ? undefined : readTime(read(name), now),
        ),
        ...["x-ratelimit", "x-rate-limit", "ratelimit"].map((prefix) =>
            readReset(read, prefix, now),
        ),
        ...["x-ratelimit-reset-after", "x-rate-limit-reset-after"].map(
            (name) =>
                hasQuotaLeft(read, name.replace("-after", ""))
                    ? undefined
                    : readSeconds(read(name)),
        ),
        readCombinedHeader(read("ratelimit"), now),
        readQuotaHeader(read("ratelimit")),
        readQuotaHeader(read("ratelimit-policy")),
    ].filter((wait): wait is number => Number.isFinite(wait));

    return waits.length === 0
        ? undefined
        : Math.max(0, Math.round(Math.max(...waits)));
}

/** Reads a plain non-negative number. */
function readNumber(text: string | undefined): number | undefined {
    const trimmed = text?.trim() ?? "";

    return /^\d+(?:\.\d+)?$/.test(trimmed) ? Number(trimmed) : undefined;
}

/** Reads `Retry-After`, when there is one. */
function readRetryAfter(
    value: string | undefined,
    now: number,
): number | undefined {
    return value === undefined ? undefined : getRetryAfter({ value, now });
}

/** Whether the `remaining` header next to a reset header is above 0. */
function hasQuotaLeft(
    read: (name: string) => string | undefined,
    resetName: string,
): boolean {
    const remaining = readNumber(read(resetName.replace("reset", "remaining")));

    return remaining !== undefined && remaining > 0;
}

/** Reads a duration such as `2m59.56s` or `120ms`. */
function readDuration(text: string | undefined): number | undefined {
    const trimmed = text?.trim();
    if (!trimmed) return undefined;

    let total = 0;
    // The bounded digit counts keep the search linear.
    const rest = trimmed.replace(
        /(\d{1,12}(?:\.\d{1,12})?)(ms|h|m|s)/g,
        (_part, amount: string, unit: string) => {
            total += Number(amount) * unitMilliseconds[unit]!;

            return "";
        },
    );

    return rest === "" ? total : undefined;
}

/** Reads an RFC 3339 time as the wait until it. */
function readTime(text: string | undefined, now: number): number | undefined {
    const trimmed = text?.trim() ?? "";
    if (
        !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/i.test(
            trimmed,
        )
    ) {
        return undefined;
    }

    return Math.max(0, Date.parse(trimmed) - now);
}

/** Reads `<prefix>-reset`, which counts only with no calls left. */
function readReset(
    read: (name: string) => string | undefined,
    prefix: string,
    now: number,
): number | undefined {
    if (readNumber(read(`${prefix}-remaining`)) !== 0) return undefined;

    return readResetWait(readNumber(read(`${prefix}-reset`)), now);
}

/** Reads a number of seconds as milliseconds. */
function readSeconds(text: string | undefined): number | undefined {
    const seconds = readNumber(text);

    return seconds === undefined ? undefined : seconds * 1000;
}

/** Reads the earlier `RateLimit: limit=100, remaining=0, reset=30`. */
function readCombinedHeader(
    text: string | undefined,
    now: number,
): number | undefined {
    const values = new Map(
        text?.split(/[,;]/).map((part) => {
            const [key = "", value] = part.split("=");

            return [key.trim().toLowerCase(), readNumber(value)];
        }),
    );
    if (values.get("remaining") !== 0) return undefined;

    return readResetWait(values.get("reset"), now);
}

/**
 * Reads `RateLimit` or `RateLimit-Policy`: for each policy with nothing
 * available (`a=0` or `r=0`), the longer of its `w` and `t` seconds.
 */
function readQuotaHeader(text: string | undefined): number | undefined {
    let longest: number | undefined;
    for (const policy of text?.split(",") ?? []) {
        const parameters = new Map(
            policy.split(";").map((part) => {
                const [key = "", value] = part.split("=");

                return [key.trim().toLowerCase(), readNumber(value)];
            }),
        );
        const available = parameters.get("a") ?? parameters.get("r");
        if (available !== 0) continue;

        for (const seconds of [parameters.get("w"), parameters.get("t")]) {
            if (seconds === undefined) continue;
            longest = Math.max(longest ?? 0, seconds * 1000);
        }
    }

    return longest;
}

/** Turns a reset number into a wait, telling its form by its size. */
function readResetWait(
    reset: number | undefined,
    now: number,
): number | undefined {
    if (reset === undefined) return undefined;
    if (reset >= 1e12) return reset - now;

    return reset >= 1e9 ? reset * 1000 - now : reset * 1000;
}
