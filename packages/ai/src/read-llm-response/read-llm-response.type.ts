import type { LlmProviderType } from "../types/llm-provider.type.js";

/** Arguments of `readLlmResponse`. */
export type ReadLlmResponseArgumentsType = {
    /**
     * The parsed body of a reply that is not streamed, or the object the
     * provider's SDK returns for it.
     */
    response: unknown;
    /** The API the reply came from. */
    provider: LlmProviderType;
};

/**
 * Why the reply ended: `"stop"` it is complete, `"toolCalls"` it waits for tool
 * results, `"length"` it was cut off at a token limit, `"contentFilter"` a
 * filter or the model refused, `"paused"` Anthropic paused a long turn, or
 * stopped after a compaction, and the turn is to be sent back, `"error"`
 * generation failed, and `"other"` any reason not listed.
 */
export type LlmFinishReasonType =
    | "stop"
    | "toolCalls"
    | "length"
    | "contentFilter"
    | "paused"
    | "error"
    | "other";

/** A tool the model asks the app to run. */
export type LlmToolCallType = {
    /**
     * The id the result is sent back with: for an MCP approval request, its
     * `approval_request_id`. Gemini may give none, and then it is `undefined`.
     */
    id: string | undefined;
    /**
     * The name of the tool. For a tool of the Responses API that is not a
     * function, the item type, such as `"computer_call"`.
     */
    name: string;
    /**
     * The parsed arguments. The text as it came when it is not valid JSON,
     * or when it is the free text of an OpenAI custom tool.
     */
    arguments: unknown;
    /**
     * `false` when the arguments should be JSON and are not, or were never
     * sent because the token limit cut the reply off.
     */
    isValidArguments: boolean;
};

/** The tokens of one reply, counted the same way for every provider. */
export type LlmUsageType = {
    /** All input tokens, the cached and the cache-writing ones included. */
    inputTokens: number;
    /** The part of `inputTokens` read from a cache. */
    cachedInputTokens: number;
    /** The part of `inputTokens` written to a cache. */
    cacheWriteTokens: number;
    /** All output tokens, the reasoning ones included. */
    outputTokens: number;
    /** The part of `outputTokens` spent on reasoning. */
    reasoningTokens: number;
};

/**
 * A web page or document a reply cites. A field the provider does not give is
 * `undefined`.
 */
export type LlmSourceType = {
    /**
     * The address of the page. Gemini gives a redirect address for a page of
     * Google Search. `undefined` for a document that has none.
     */
    url: string | undefined;
    /** The title. Gemini gives the site name for a page of Google Search. */
    title: string | undefined;
    /** The passage of the source the provider quotes: Anthropic and Gemini file search. */
    citedText: string | undefined;
    /**
     * The id of a document with no URL: the file id of OpenAI and Anthropic,
     * or the `source` of an Anthropic search result that is not an `http` or
     * `https` address.
     */
    documentId: string | undefined;
    /**
     * For an Anthropic document citation, the 0-based position of the document
     * among the documents of the request.
     */
    documentIndex: number | undefined;
};

/** One place in the answer text that cites a source. */
export type LlmCitationType = {
    /** The place of the source in `sources`, from 0. */
    sourceIndex: number;
    /** Where the cited part starts in `text`, as a string offset. */
    start: number;
    /** Where it ends in `text`, exclusive: put a citation mark here. */
    end: number;
};

/** What one reply of a model holds. */
export type LlmResponseType = {
    /** The answer text, joined; a refusal message is part of it. */
    text: string;
    /** The reasoning text the provider shows, or `""`. */
    reasoning: string;
    /**
     * The sources the reply cites, each once, in the order they first appear,
     * or `[]`.
     */
    sources: LlmSourceType[];
    /**
     * Where `text` cites the sources, each place once, in the order the reply
     * gives them, or `[]`.
     */
    citations: LlmCitationType[];
    /** The tools to run, in order. */
    toolCalls: LlmToolCallType[];
    /** Why the reply ended. */
    finishReason: LlmFinishReasonType;
    /** The token counts, or `undefined` when the reply has none. */
    usage: LlmUsageType | undefined;
    /**
     * The assistant turn in the provider's own shape, to send back in the next
     * request: the `content` blocks of Anthropic, the `parts` of Gemini, the
     * `output` items of the Responses API or the `message` of Chat
     * Completions. `undefined` when the reply has none.
     */
    turn: unknown;
};
