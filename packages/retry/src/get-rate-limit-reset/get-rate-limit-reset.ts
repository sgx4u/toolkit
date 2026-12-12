import { parseDurationText, parseIsoDateTime } from "@sgx4u/date-time";
import {
    githubUnspecifiedLimitDelayMilliseconds,
    millisecondsPerSecond,
} from "../constants/retry-defaults.constants.js";
import { assertFiniteNumber } from "../utils/assert-number.util.js";
import { clockDurationToMilliseconds } from "../utils/clock-duration.util.js";
import { readHeaders, readResponse } from "../utils/header-source.util.js";
import { parseDecimal } from "../utils/parse-decimal.util.js";
import { readRetryAfter } from "../utils/retry-after.util.js";
import type {
    GetRateLimitResetOptionsType,
    RateLimitResetType,
} from "./get-rate-limit-reset.type.js";

const openAIResetHeaders = [
    "x-ratelimit-reset-requests",
    "x-ratelimit-reset-tokens",
    "x-ratelimit-reset-project-tokens",
] as const;

const anthropicResetHeaders = [
    "anthropic-ratelimit-requests-reset",
    "anthropic-ratelimit-tokens-reset",
    "anthropic-ratelimit-input-tokens-reset",
    "anthropic-ratelimit-output-tokens-reset",
] as const;

/**
 * Returns the longest wait any recognized rate-limit header asks for.
 *
 * OpenAI and Groq send Go-style durations on `x-ratelimit-reset-requests`,
 * `x-ratelimit-reset-tokens`, and `x-ratelimit-reset-project-tokens`.
 * Anthropic sends RFC 3339 timestamps on its `anthropic-ratelimit-*-reset`
 * headers. GitHub sends `x-ratelimit-reset` as UTC epoch seconds when
 * `x-ratelimit-remaining` is `0`, and a 403 or 429 with GitHub rate-limit
 * headers but neither that reset nor `Retry-After` waits 60 seconds. IETF
 * `RateLimit` and `RateLimit-Policy` wait `w` or `t` seconds when the
 * available count (`a` or `r`) is 0. Mistral documents no reset header;
 * only `Retry-After` is read for it. The result is never negative and
 * never `NaN`. A source with no recognized header returns `undefined`.
 *
 * @throws {@link TypeError} When `now` is not a number.
 * @throws {@link RangeError} When `now` is not finite.
 * @example
 * getRateLimitReset(
 *   new Headers({ "x-ratelimit-reset-requests": "1s" }),
 *   { now: 0 },
 * ); // { delay: 1000, source: "x-ratelimit-reset-requests" }
 */
export function getRateLimitReset(
    source: Response | Headers,
    options?: GetRateLimitResetOptionsType,
): RateLimitResetType | undefined {
    const now =
        options?.now === undefined
            ? Date.now()
            : assertFiniteNumber({
                  functionName: "getRateLimitReset",
                  name: "options.now",
                  value: options.now,
              });
    const headers = readHeaders(source);
    if (headers === undefined) return undefined;

    let best: RateLimitResetType | undefined;
    const consider = (delay: number | undefined, headerName: string): void => {
        if (delay === undefined || !Number.isFinite(delay)) return;

        const nonNegativeDelay = Math.max(0, delay);
        if (best === undefined || nonNegativeDelay > best.delay) {
            best = { delay: nonNegativeDelay, source: headerName };
        }
    };

    for (const headerName of openAIResetHeaders) {
        const value = headers.get(headerName);
        if (value === null) continue;
        consider(delayFromGoDuration(value), headerName);
    }

    for (const headerName of anthropicResetHeaders) {
        const value = headers.get(headerName);
        if (value === null) continue;
        consider(delayFromTimestamp(value, now), headerName);
    }

    const remaining = headers.get("x-ratelimit-remaining");
    const reset = headers.get("x-ratelimit-reset");
    if (remaining !== null && remaining.trim() === "0" && reset !== null) {
        consider(delayFromEpochSeconds(reset, now), "x-ratelimit-reset");
    }

    const retryAfter = readRetryAfter({ source, now });
    if (retryAfter !== undefined) {
        consider(retryAfter.delay, retryAfter.source);
    }

    consider(delayFromRateLimitHeader(headers.get("ratelimit")), "RateLimit");
    consider(
        delayFromRateLimitHeader(headers.get("ratelimit-policy")),
        "RateLimit-Policy",
    );

    if (best === undefined) {
        consider(githubMinimumWait(source, headers), "github-minimum-wait");
    }

    return best;
}

function delayFromGoDuration(value: string): number | undefined {
    const duration = parseDurationText(value.trim());
    if (duration === undefined) return undefined;

    return clockDurationToMilliseconds(duration);
}

function delayFromTimestamp(value: string, now: number): number | undefined {
    const date = parseIsoDateTime({ value: value.trim() });
    if (date === undefined) return undefined;

    return Math.max(0, date.getTime() - now);
}

function delayFromEpochSeconds(value: string, now: number): number | undefined {
    const seconds = parseDecimal(value);
    if (seconds === undefined) return undefined;

    return Math.max(0, Math.round(seconds * millisecondsPerSecond - now));
}

/**
 * Waits the longer of `w` and `t` when `a` or `r` is 0.
 *
 * Draft 12 writes `RateLimit: "default";a=0;w=30`. Earlier drafts use
 * `r` for the remaining count and `t` for seconds until reset. A policy
 * with quota left asks for no wait.
 */
function delayFromRateLimitHeader(value: string | null): number | undefined {
    if (value === null || value.trim().length === 0) return undefined;

    let longestSeconds = -1;
    for (const parameters of readStructuredPolicies(value)) {
        const available = parameters.has("a")
            ? parameters.get("a")
            : parameters.get("r");
        if (available !== 0) continue;

        const windows = [parameters.get("w"), parameters.get("t")].filter(
            (window): window is number =>
                window !== undefined && Number.isFinite(window) && window >= 0,
        );
        if (windows.length === 0) continue;

        longestSeconds = Math.max(longestSeconds, ...windows);
    }

    if (longestSeconds < 0) return undefined;

    return Math.round(longestSeconds * millisecondsPerSecond);
}

/**
 * GitHub tells clients to wait at least a minute when a 403 or 429 has
 * neither `Retry-After` nor a primary reset. The markers keep that floor
 * off providers that also use 403 or 429 for other errors.
 */
function githubMinimumWait(
    source: Response | Headers,
    headers: Headers,
): number | undefined {
    const response = readResponse(source);
    if (response === undefined) return undefined;
    if (response.status !== 403 && response.status !== 429) return undefined;
    if (!hasGitHubRateLimitMarker(headers)) return undefined;

    return githubUnspecifiedLimitDelayMilliseconds;
}

function readStructuredPolicies(value: string): Array<Map<string, number>> {
    const policies: Array<Map<string, number>> = [];
    let position = 0;

    while (position < value.length) {
        position = skipListSeparator(value, position);
        if (position >= value.length) break;

        const item = readStructuredItem(value, position);
        if (item === undefined || item.end <= position) break;

        policies.push(item.parameters);
        position = item.end;
    }

    return policies;
}

function hasGitHubRateLimitMarker(headers: Headers): boolean {
    return (
        headers.has("x-github-request-id") ||
        headers.has("x-github-media-type") ||
        headers.has("x-ratelimit-resource") ||
        headers.has("x-ratelimit-used") ||
        headers.has("x-ratelimit-remaining") ||
        headers.has("x-ratelimit-reset") ||
        headers.has("x-ratelimit-limit")
    );
}

function skipListSeparator(value: string, position: number): number {
    let index = skipSpaces(value, position);
    while (value[index] === ",") {
        index = skipSpaces(value, index + 1);
    }

    return index;
}

function readStructuredItem(
    value: string,
    position: number,
): { parameters: Map<string, number>; end: number } | undefined {
    let index = position;
    const character = value[index];
    if (character === undefined) return undefined;

    if (character === '"') {
        const quoted = readQuotedString(value, index);
        if (quoted === undefined) return undefined;
        index = quoted.end;
    } else if (isNumberStart(character)) {
        const number = readStructuredNumber(value, index);
        if (number === undefined) return undefined;
        index = number.end;
    } else if (isTokenCharacter(character)) {
        index = readTokenEnd(value, index);
    } else {
        return undefined;
    }

    const parameters = new Map<string, number>();
    while (index < value.length) {
        const afterSpace = skipSpaces(value, index);
        if (value[afterSpace] !== ";") break;

        index = skipSpaces(value, afterSpace + 1);
        const keyEnd = readTokenEnd(value, index);
        if (keyEnd === index) return undefined;

        const key = value.slice(index, keyEnd).toLowerCase();
        index = keyEnd;
        if (value[index] !== "=") continue;

        index += 1;
        const parameterValue = readParameterValue(value, index);
        if (parameterValue === undefined) return undefined;

        if (parameterValue.number !== undefined) {
            parameters.set(key, parameterValue.number);
        }
        index = parameterValue.end;
    }

    return { parameters, end: index };
}

function skipSpaces(value: string, position: number): number {
    let index = position;
    while (
        index < value.length &&
        (value[index] === " " || value[index] === "\t")
    ) {
        index += 1;
    }

    return index;
}

function readParameterValue(
    value: string,
    position: number,
): { number: number | undefined; end: number } | undefined {
    const character = value[position];
    if (character === undefined) return undefined;

    if (character === '"') {
        const quoted = readQuotedString(value, position);
        if (quoted === undefined) return undefined;
        return { number: undefined, end: quoted.end };
    }

    if (isNumberStart(character)) {
        const number = readStructuredNumber(value, position);
        if (number === undefined) return undefined;
        return { number: number.value, end: number.end };
    }

    if (isTokenCharacter(character)) {
        return { number: undefined, end: readTokenEnd(value, position) };
    }

    return undefined;
}

function readTokenEnd(value: string, position: number): number {
    let index = position;
    while (index < value.length && isTokenCharacter(value[index] ?? "")) {
        index += 1;
    }

    return index;
}

function isTokenCharacter(character: string): boolean {
    if (isDigit(character)) return true;
    if (character >= "A" && character <= "Z") return true;
    if (character >= "a" && character <= "z") return true;

    return "!#$%&'*+-.^_`|~".includes(character);
}

function readStructuredNumber(
    value: string,
    position: number,
): { value: number; end: number } | undefined {
    let index = position;
    if (value[index] === "-") index += 1;

    const wholeStart = index;
    while (index < value.length && isDigit(value[index] ?? "")) index += 1;
    if (index === wholeStart) return undefined;

    if (value[index] === ".") {
        const fractionStart = index + 1;
        index = fractionStart;
        while (index < value.length && isDigit(value[index] ?? "")) index += 1;
        if (index === fractionStart) return undefined;
    }

    const parsed = Number(value.slice(position, index));
    if (!Number.isFinite(parsed)) return undefined;

    return { value: parsed, end: index };
}

function isNumberStart(character: string): boolean {
    return character === "-" || isDigit(character);
}

function readQuotedString(
    value: string,
    position: number,
): { end: number } | undefined {
    let index = position + 1;
    while (index < value.length) {
        const character = value[index];
        if (character === "\\") {
            index += 2;
            continue;
        }
        if (character === '"') return { end: index + 1 };
        index += 1;
    }

    return undefined;
}

function isDigit(character: string): boolean {
    return character >= "0" && character <= "9";
}
