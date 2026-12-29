import {
    anthropicCodes,
    anthropicTypes,
    anthropicWording,
    geminiStatuses,
    geminiWording,
    openaiCodes,
    openaiOversizeWording,
    openaiTypes,
    openaiWording,
} from "../data/error-kinds.data.js";
import { readErrorBody } from "../utils/error-body.util.js";
import type { ErrorBodyType } from "../utils/error-body.util.js";
import { isDailyQuota } from "../utils/gemini-quota.util.js";
import type { LlmErrorKindType, LlmErrorType } from "./parse-llm-error.type.js";

type ReadingType = {
    provider: LlmErrorType["provider"];
    code: string | undefined;
    kind: LlmErrorKindType | undefined;
};

/**
 * Reads the error of OpenAI, Anthropic or Gemini as one shape that says what
 * to do about it.
 *
 * The argument is a parsed body, its JSON text, or the error the provider's
 * JavaScript SDK throws. The kind comes from the provider's error code, type or
 * status. The words of the message are read only for a case the code does not
 * tell, such as a prompt that is too long for Anthropic or Gemini, or one
 * OpenAI request above the whole per-minute token limit, which is
 * `invalidRequest` and not retryable. A name that is not known falls back to
 * the HTTP status; a request timeout, 408, and for OpenAI and Anthropic a
 * conflict, 409, is `serverError`, as their SDKs retry it. OpenAI files some
 * refused requests, such as one with no API key, under its general type
 * `invalid_request_error`, so an SDK error with status 401 or 403 and that type
 * alone is `authentication`. An `error` with no name but a `code` from 400 to
 * 599, as a number or its digits, as some OpenAI-compatible servers send, is
 * read by that status, and so is an `error` with a text `message` when the
 * value around it has a numeric `status` of 400 or more, as the OpenAI SDK
 * error of such a server does; its `provider` is `"openai"`. `rateLimit`,
 * `overloaded` and `serverError` are retryable.
 *
 * The result is `undefined` for a value in none of the three shapes, such as
 * a network error, an HTML page or a body with another layout, and for an
 * unknown name without a status, such as an error event in a stream that has
 * no code. Nothing throws and no input is mutated.
 *
 * @example
 * parseLlmError({
 *     error: { message: "Slow down.", type: "rate_limit_error", code: "slow_down" },
 * })
 * // { kind: "rateLimit", message: "Slow down.", status: undefined, code: "slow_down", provider: "openai", isRetryable: true }
 * parseLlmError({
 *     type: "error",
 *     error: { type: "invalid_request_error", message: "prompt is too long: 9 tokens > 8 maximum" },
 * })?.kind // "contextTooLong"
 * parseLlmError(new Error("Connection error.")) // undefined
 * @see {@link getGeminiRetryDelay} Reads how long a Gemini error asks to wait.
 * @see {@link readLlmStream} Rejects with an error this function reads.
 */
export function parseLlmError(error: unknown): LlmErrorType | undefined {
    const found = readErrorBody(error);
    if (found === undefined) return undefined;

    const { message: text, code } = found.error;
    const message = typeof text === "string" ? text : "";
    const reading = readReading(found, message);
    if (reading === undefined) return undefined;

    const status = found.status ?? readCodeStatus(code);
    const kind = reading.kind ?? readStatusKind(status, reading.provider);
    if (kind === undefined) return undefined;

    return {
        kind,
        message,
        status,
        code: reading.code,
        provider: reading.provider,
        isRetryable: ["rateLimit", "overloaded", "serverError"].includes(kind),
    };
}

/** Tells the three body shapes apart and reads the names each one uses. */
function readReading(
    { error, body, status: sdkStatus }: ErrorBodyType,
    message: string,
): ReadingType | undefined {
    const { type, code, status, details } = error;
    if (body["type"] === "error" && typeof type === "string") {
        const detail = (details as { error_code?: unknown } | null | undefined)
            ?.error_code;
        const name = typeof detail === "string" ? detail : undefined;
        return {
            provider: "anthropic",
            code: name ?? type,
            kind:
                lookUp(anthropicCodes, name) ??
                matchWording(anthropicWording, message) ??
                lookUp(anthropicTypes, type),
        };
    }
    if (typeof status === "string" && typeof code === "number") {
        return {
            provider: "gemini",
            code: status,
            kind: readGeminiKind(status, details, message),
        };
    }

    const codeStatus = readCodeStatus(code) ?? 0;
    const isOpenAi =
        typeof type === "string" ||
        "param" in error ||
        body["object"] === "response" ||
        // Some compatible servers send only the HTTP status, as the code,
        // or only a message, with the status on the SDK error.
        (codeStatus >= 400 && codeStatus < 600) ||
        ((sdkStatus ?? 0) >= 400 && typeof error["message"] === "string");
    if (!isOpenAi) return undefined;

    const name =
        typeof code === "string" && readCodeStatus(code) === undefined
            ? code
            : undefined;
    // The general type says less than a status that refuses the caller.
    const isRefused =
        type === "invalid_request_error" &&
        readStatusKind(sdkStatus) === "authentication";

    return {
        provider: "openai",
        code: name ?? (typeof type === "string" ? type : undefined),
        kind:
            matchWording(openaiOversizeWording, message) ??
            lookUp(openaiCodes, name) ??
            (name === undefined
                ? matchWording(openaiWording, message)
                : undefined) ??
            (isRefused ? "authentication" : lookUp(openaiTypes, type)),
    };
}

/** The HTTP status a `code` holds, as a number or as its three digits. */
function readCodeStatus(code: unknown): number | undefined {
    if (typeof code === "number") return code;

    return typeof code === "string" && /^[45]\d\d$/.test(code)
        ? Number(code)
        : undefined;
}

/** The kind of a Gemini error, which its details can narrow. */
function readGeminiKind(
    status: string,
    details: unknown,
    message: string,
): LlmErrorKindType | undefined {
    if (status === "RESOURCE_EXHAUSTED" && isDailyQuota(details)) {
        return "quotaExceeded";
    }

    const isBadKey =
        Array.isArray(details) &&
        details.some(
            (detail: unknown) =>
                (detail as { reason?: unknown } | null)?.reason ===
                "API_KEY_INVALID",
        );
    if (isBadKey) return "authentication";

    return (
        matchWording(geminiWording, message) ?? lookUp(geminiStatuses, status)
    );
}

/** The kind listed for a name the provider sent. */
function lookUp(
    kinds: Readonly<Record<string, LlmErrorKindType>>,
    name: unknown,
): LlmErrorKindType | undefined {
    return typeof name === "string" && Object.hasOwn(kinds, name)
        ? kinds[name]
        : undefined;
}

/** The kind of the first wording the message holds. */
function matchWording(
    wording: readonly [RegExp, LlmErrorKindType][],
    message: string,
): LlmErrorKindType | undefined {
    return wording.find(([pattern]) => pattern.test(message))?.[1];
}

/** The kind an HTTP error status stands for on its own. */
function readStatusKind(
    status: number | undefined,
    provider?: LlmErrorType["provider"],
): LlmErrorKindType | undefined {
    if (status === undefined || status < 400) return undefined;
    if (status === 401 || status === 403) return "authentication";
    if (status === 402) return "quotaExceeded";
    if (status === 429) return "rateLimit";
    if (status === 503 || status === 529) return "overloaded";
    // The SDKs retry a request timeout, and those of OpenAI and Anthropic a
    // conflict, which is how a lock timeout arrives.
    if (status === 408 || (status === 409 && provider !== "gemini")) {
        return "serverError";
    }

    return status < 500 ? "invalidRequest" : "serverError";
}
