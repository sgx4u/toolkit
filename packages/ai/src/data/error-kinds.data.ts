import type { LlmErrorKindType } from "../parse-llm-error/parse-llm-error.type.js";

type KindsType = Readonly<Record<string, LlmErrorKindType>>;

// The names below were read from each provider's documentation on 2026-12-23.

// https://developers.openai.com/api/docs/guides/error-codes
// https://developers.openai.com/api/reference/resources/responses/methods/create
// `context_length_exceeded` is listed at
// https://developers.openai.com/api/docs/guides/agents-api/errors
export const openaiCodes: KindsType = {
    context_length_exceeded: "contextTooLong",
    credit_balance_exhausted: "quotaExceeded",
    organization_spend_limit_exceeded: "quotaExceeded",
    project_spend_limit_exceeded: "quotaExceeded",
    api_key_spend_limit_exceeded: "quotaExceeded",
    organization_usage_limit_exceeded: "quotaExceeded",
    insufficient_quota: "quotaExceeded",
    rate_limit_exceeded: "rateLimit",
    slow_down: "rateLimit",
    server_is_overloaded: "overloaded",
    server_error: "serverError",
    vector_store_timeout: "serverError",
    content_filter: "contentFiltered",
    bio_policy: "contentFiltered",
    misalignment_policy_violation: "contentFiltered",
    image_content_policy_violation: "contentFiltered",
    invalid_api_key: "authentication",
    model_not_found: "invalidRequest",
    invalid_prompt: "invalidRequest",
    data_residency_mismatch: "invalidRequest",
    invalid_image: "invalidRequest",
    invalid_image_format: "invalidRequest",
    invalid_base64_image: "invalidRequest",
    invalid_image_url: "invalidRequest",
    image_too_large: "invalidRequest",
    image_too_small: "invalidRequest",
    image_parse_error: "invalidRequest",
    invalid_image_mode: "invalidRequest",
    image_file_too_large: "invalidRequest",
    unsupported_image_media_type: "invalidRequest",
    empty_image_file: "invalidRequest",
    failed_to_download_image: "invalidRequest",
    image_file_not_found: "invalidRequest",
};

export const openaiTypes: KindsType = {
    insufficient_quota: "quotaExceeded",
    rate_limit_error: "rateLimit",
    service_unavailable_error: "overloaded",
    server_error: "serverError",
    invalid_request_error: "invalidRequest",
};

// https://platform.claude.com/docs/en/api/errors
export const anthropicCodes: KindsType = {
    enforced_spend_limit_reached: "quotaExceeded",
    contract_spend_limit_reached: "quotaExceeded",
    linked_organization_spend_limit_reached: "quotaExceeded",
};

export const anthropicTypes: KindsType = {
    invalid_request_error: "invalidRequest",
    authentication_error: "authentication",
    billing_error: "quotaExceeded",
    permission_error: "authentication",
    not_found_error: "invalidRequest",
    conflict_error: "invalidRequest",
    request_too_large: "invalidRequest",
    rate_limit_error: "rateLimit",
    api_error: "serverError",
    timeout_error: "serverError",
    overloaded_error: "overloaded",
};

// https://ai.google.dev/gemini-api/docs/troubleshooting
// `generateContent` answers with the status names of
// https://github.com/googleapis/googleapis/blob/master/google/rpc/code.proto
// `API_KEY_INVALID` is a reason of
// https://github.com/googleapis/googleapis/blob/master/google/api/error_reason.proto
export const geminiStatuses: KindsType = {
    INVALID_ARGUMENT: "invalidRequest",
    FAILED_PRECONDITION: "invalidRequest",
    OUT_OF_RANGE: "invalidRequest",
    NOT_FOUND: "invalidRequest",
    UNAUTHENTICATED: "authentication",
    PERMISSION_DENIED: "authentication",
    RESOURCE_EXHAUSTED: "rateLimit",
    UNAVAILABLE: "overloaded",
    UNIMPLEMENTED: "invalidRequest",
    INTERNAL: "serverError",
    DATA_LOSS: "serverError",
    UNKNOWN: "serverError",
    DEADLINE_EXCEEDED: "serverError",
};

// Cases a provider gives no code for, known by the words of the message.
// Each message was read at the address above it.

// https://developers.openai.com/cookbook/examples/embedding_long_inputs
export const openaiWording: readonly [RegExp, LlmErrorKindType][] = [
    [/maximum context length/i, "contextTooLong"],
];

// One request larger than the whole per-minute limit: it comes with the code
// `rate_limit_exceeded`, but no wait helps. Not in the documentation; OpenAI's
// developer forum shows the message:
// https://community.openai.com/t/rate-limit-stated-in-error-message-doest-match-my-rate-limit/1248851
export const openaiOversizeWording: readonly [RegExp, LlmErrorKindType][] = [
    [/request too large.{0,200}?on tokens per min/i, "invalidRequest"],
];

// https://platform.claude.com/docs/en/build-with-claude/context-windows
// https://platform.claude.com/docs/en/api/rate-limits
// An empty credit balance comes as `invalid_request_error`. Not in the
// documentation; users report the message:
// https://github.com/anthropics/anthropic-sdk-typescript/issues/618
// Models older than Claude 4.5 refuse a prompt and `max_tokens` that together
// pass the context window. The context windows page does not quote the
// message; users report it:
// https://github.com/anthropics/claude-code/issues/228
export const anthropicWording: readonly [RegExp, LlmErrorKindType][] = [
    [/prompt is too long/i, "contextTooLong"],
    [/exceed context limit/i, "contextTooLong"],
    [/credit balance is too low/i, "quotaExceeded"],
    [
        /reached your (?:specified )?(?:workspace )?API usage limits/i,
        "quotaExceeded",
    ],
];

// Not in the documentation; Google's developer forum shows the message:
// https://discuss.ai.google.dev/t/help-with-error-the-input-token-count-35868-exceeds-the-maximum-number-of-tokens-allowed-32768/70784
export const geminiWording: readonly [RegExp, LlmErrorKindType][] = [
    [/input token count[^.]{0,40}exceeds the maximum/i, "contextTooLong"],
];
