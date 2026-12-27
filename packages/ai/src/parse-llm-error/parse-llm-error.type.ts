/** What went wrong, in terms an app can act on. */
export type LlmErrorKindType =
    /** Too many requests or tokens in a short time. */
    | "rateLimit"
    /** A daily quota, a spend limit or the credit is used up. */
    | "quotaExceeded"
    /** The input does not fit the context window of the model. */
    | "contextTooLong"
    /** A policy or safety filter refused the request. */
    | "contentFiltered"
    /** The key is wrong, or it may not use what was asked for. */
    | "authentication"
    /** The request itself has to change. */
    | "invalidRequest"
    /** The model has no capacity at the moment. */
    | "overloaded"
    /** The provider failed or ran out of time. */
    | "serverError";

/** An error of a model provider, read from its body. */
export type LlmErrorType = {
    /** What went wrong. */
    kind: LlmErrorKindType;
    /** The provider's message, or `""` when the body has none. */
    message: string;
    /**
     * The HTTP status: that of the SDK error, or the `code` of the body when it
     * is a number, as Gemini and some compatible servers send, or the digits of
     * one from 400 to 599. `undefined` when neither gives one.
     */
    status: number | undefined;
    /**
     * The provider's own name for the error: the error code, or the type or
     * status when the body has no code.
     */
    code: string | undefined;
    /**
     * Whose body shape it is. `"openai"` covers both OpenAI APIs and the
     * servers that answer in the same shape.
     */
    provider: "openai" | "anthropic" | "gemini";
    /** Whether the same request may work after a wait. */
    isRetryable: boolean;
};
