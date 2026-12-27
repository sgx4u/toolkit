import { describe, expect, it } from "vitest";
import { parseLlmError } from "./parse-llm-error.js";

const openai = (
    code: unknown,
    type = "invalid_request_error",
    message = "m",
) => ({
    error: { message, type, param: null, code },
});
const anthropic = (type: string, message = "m", errorCode?: string) => ({
    type: "error",
    error: {
        type,
        message,
        ...(errorCode && { details: { error_code: errorCode } }),
    },
    request_id: "req_1",
});
const gemini = (
    code: number,
    status: string,
    message = "m",
    details?: unknown[],
) => ({ error: { code, status, message, details } });

describe("parseLlmError", () => {
    it.each([
        [openai("context_length_exceeded"), "contextTooLong"],
        [openai("insufficient_quota", "insufficient_quota"), "quotaExceeded"],
        [
            openai("credit_balance_exhausted", "insufficient_quota"),
            "quotaExceeded",
        ],
        [openai("rate_limit_exceeded", "requests"), "rateLimit"],
        [
            openai("server_is_overloaded", "service_unavailable_error"),
            "overloaded",
        ],
        [openai(null, "server_error"), "serverError"],
        [openai("invalid_api_key"), "authentication"],
        [openai("misalignment_policy_violation"), "contentFiltered"],
        [openai(null), "invalidRequest"],
        [
            openai(
                null,
                "invalid_request_error",
                "This model's maximum context length is 8",
            ),
            "contextTooLong",
        ],
        [anthropic("overloaded_error"), "overloaded"],
        [anthropic("authentication_error"), "authentication"],
        [anthropic("billing_error"), "quotaExceeded"],
        [anthropic("rate_limit_error"), "rateLimit"],
        [
            anthropic("rate_limit_error", "m", "enforced_spend_limit_reached"),
            "quotaExceeded",
        ],
        [anthropic("invalid_request_error"), "invalidRequest"],
        [
            anthropic(
                "invalid_request_error",
                "prompt is too long: 9 tokens > 8 maximum",
            ),
            "contextTooLong",
        ],
        [
            anthropic(
                "invalid_request_error",
                "input length and `max_tokens` exceed context limit: 9 + 2 > 10, decrease input length or `max_tokens` and try again",
            ),
            "contextTooLong",
        ],
        [
            anthropic(
                "invalid_request_error",
                "You have reached your specified API usage limits.",
            ),
            "quotaExceeded",
        ],
        [
            anthropic(
                "invalid_request_error",
                "Your credit balance is too low to access the Anthropic API.",
            ),
            "quotaExceeded",
        ],
        [gemini(429, "RESOURCE_EXHAUSTED"), "rateLimit"],
        [
            gemini(429, "RESOURCE_EXHAUSTED", "m", [
                {
                    "@type": "type.googleapis.com/google.rpc.QuotaFailure",
                    violations: [{ quotaId: "RequestsPerDay" }],
                },
            ]),
            "quotaExceeded",
        ],
        [
            gemini(400, "INVALID_ARGUMENT", "API key not valid.", [
                { reason: "API_KEY_INVALID" },
            ]),
            "authentication",
        ],
        [
            gemini(
                400,
                "INVALID_ARGUMENT",
                "The input token count (9) exceeds the maximum number of tokens allowed (8).",
            ),
            "contextTooLong",
        ],
        [gemini(503, "UNAVAILABLE"), "overloaded"],
        [gemini(504, "DEADLINE_EXCEEDED"), "serverError"],
        [gemini(499, "CANCELLED"), "invalidRequest"],
    ])("reads %j as %s", (body, kind) => {
        expect(parseLlmError(body)?.kind).toBe(kind);
    });

    it("reads a numeric code with no other name as the HTTP status", () => {
        const body = { error: { code: 429, message: "Slow down." } };
        const expected = {
            kind: "rateLimit",
            message: "Slow down.",
            status: 429,
            code: undefined,
            provider: "openai",
            isRetryable: true,
        };
        expect(parseLlmError(body)).toEqual(expected);
        expect(
            parseLlmError(
                Object.assign(new Error(JSON.stringify(body)), {
                    status: 429,
                }),
            ),
        ).toEqual(expected);
        expect(parseLlmError({ error: { code: 1001 } })).toBeUndefined();
        expect(parseLlmError({ error: { code: -32000 } })).toBeUndefined();
    });

    it.each([401, 403])(
        "reads a general OpenAI type by the refused status %d",
        (status) => {
            expect(parseLlmError({ status, ...openai(null) })?.kind).toBe(
                "authentication",
            );
            expect(
                parseLlmError({ status, ...openai("model_not_found") })?.kind,
            ).toBe("invalidRequest");
        },
    );

    it("reads a code that is the digits of a status as that status", () => {
        const error = { code: "429", message: "m" };

        expect(parseLlmError({ error })).toMatchObject({
            kind: "rateLimit",
            status: 429,
            code: undefined,
            provider: "openai",
        });
        expect(
            parseLlmError(
                openai(
                    "400",
                    "BadRequestError",
                    "This model's maximum context length is 8",
                ),
            ),
        ).toMatchObject({ kind: "contextTooLong", code: "BadRequestError" });
        expect(parseLlmError({ error: { code: "200" } })).toBeUndefined();
    });

    it("gives every field", () => {
        expect(parseLlmError(gemini(503, "UNAVAILABLE", "Busy."))).toEqual({
            kind: "overloaded",
            message: "Busy.",
            status: 503,
            code: "UNAVAILABLE",
            provider: "gemini",
            isRetryable: true,
        });
    });

    it("reads the error of the OpenAI SDK", () => {
        const error = {
            status: 429,
            message: "429 Rate limit reached.",
            error: openai("rate_limit_exceeded", "requests").error,
        };
        expect(parseLlmError(error)).toMatchObject({
            kind: "rateLimit",
            status: 429,
            provider: "openai",
        });
    });

    it("reads the error of the Anthropic SDK", () => {
        const body = anthropic("overloaded_error", "Overloaded");
        const error = { status: 529, message: "529 {}", error: body };
        expect(parseLlmError(error)).toMatchObject({
            message: "Overloaded",
            status: 529,
            code: "overloaded_error",
            provider: "anthropic",
        });
    });

    it("reads the error of the Google SDK and body text", () => {
        const text = JSON.stringify(gemini(429, "RESOURCE_EXHAUSTED"));
        const error = Object.assign(new Error(text), { status: 429 });
        expect(parseLlmError(error)?.kind).toBe("rateLimit");
        expect(parseLlmError(text)?.kind).toBe("rateLimit");
        expect(parseLlmError([JSON.parse(text)])?.kind).toBe("rateLimit");
    });

    it("reads a failed OpenAI response", () => {
        const response = {
            object: "response",
            status: "failed",
            error: { code: "server_error", message: "Failed." },
        };
        expect(parseLlmError(response)?.kind).toBe("serverError");
    });

    it.each([
        [402, "quotaExceeded"],
        [403, "authentication"],
        [429, "rateLimit"],
        [529, "overloaded"],
        [502, "serverError"],
        [422, "invalidRequest"],
    ])("falls back to status %i for an unknown name", (status, kind) => {
        const error = { status, error: openai("odd", "odd").error };
        expect(parseLlmError(error)).toMatchObject({ kind, code: "odd" });
    });

    it("reads an error with only a message by the status around it", () => {
        const error = { status: 429, error: { message: "slow" } };
        expect(parseLlmError(error)).toEqual({
            kind: "rateLimit",
            message: "slow",
            status: 429,
            code: undefined,
            provider: "openai",
            isRetryable: true,
        });
    });

    it.each([
        { error: { message: "slow" } },
        { status: 200, error: { message: "slow" } },
        { status: 429, error: {} },
        undefined,
        "<html>502</html>",
        new Error("Connection error."),
        { error: "model not found" },
        { error: { message: "no", code: 1001 } },
        { error: { code: "rate_limit_exceeded", message: "no" } },
        openai("odd", "odd"),
        openai("toString", "constructor"),
        // A Responses stream error event without a code, as the reader rejects.
        { error: { type: "error", code: null, message: "boom", param: null } },
        { response: null, error: null },
    ])("gives undefined for %j", (value) => {
        expect(parseLlmError(value)).toBeUndefined();
    });

    it.each(["", "gpt-4.1 in ", "gpt-3.5-turbo in "])(
        "does not retry one request above the token limit of %j",
        (model) => {
            const error = {
                message: `Request too large for ${model}organization org-x on tokens per min (TPM): Limit 250000, Requested 258762.`,
                type: "tokens",
                code: "rate_limit_exceeded",
                param: null,
            };
            expect(parseLlmError({ error })).toMatchObject({
                kind: "invalidRequest",
                isRetryable: false,
            });
        },
    );
});

describe("parseLlmError of a status that is retried", () => {
    const openai = (status: number): object => ({
        status,
        error: { message: "Later." },
    });

    it.each([408, 409])("reads an OpenAI %i as serverError", (status) => {
        expect(parseLlmError(openai(status))).toMatchObject({
            kind: "serverError",
            isRetryable: true,
        });
    });

    it.each([
        [408, "serverError"],
        [409, "invalidRequest"],
    ])("reads a Gemini %i of an unlisted name as %s", (code, kind) => {
        const error = { code, status: "ABORTED", message: "Later." };
        expect(parseLlmError({ error })?.kind).toBe(kind);
    });
});
