import type { CountTokensType } from "../types/chunk.type.js";

/** One chunk of a chat history. */
export type MessageChunkType<MessageType extends object> = {
    /** The messages of the chunk, the same objects in the same order. */
    messages: MessageType[];
    /** The index of the first message of the chunk in the input. */
    start: number;
    /** The index after the last message of the chunk. */
    end: number;
    /** The token count of the chunk. Never more than `maxTokens`. */
    tokenCount: number;
};

/** The arguments of `chunkMessages`. */
export type ChunkMessagesArgumentsType<MessageType extends object> = {
    /** The chat history, oldest first. */
    messages: readonly MessageType[];
    /**
     * The most tokens one chunk may hold. A positive integer.
     */
    maxTokens: number;
    /**
     * Counts the tokens of a text. Pass the tokenizer of your model for exact
     * sizes.
     *
     * @defaultValue `estimateTokenCount`
     */
    countTokens?: CountTokensType;
    /**
     * How many messages the next chunk repeats from the end of the chunk
     * before it. A non-negative integer. Fewer are repeated when they would
     * not fit, or when repeating them would separate a tool result from the
     * call it answers.
     *
     * @defaultValue 0
     */
    overlapMessages?: number;
    /**
     * Turns one message into the text that is counted. The default reads
     * `content` when it is a string, followed by `tool_calls` and
     * `function_call` as JSON when the message has them. It writes any other
     * message with `JSON.stringify`.
     *
     * @defaultValue The string `content` with the calls of the message, or
     * `JSON.stringify(message)`
     */
    toText?: (message: MessageType) => string;
    /**
     * Tokens added for each message of a chunk, on top of the counted text. A
     * non-negative integer. Use it for the role and the separators a chat
     * API counts around every message.
     *
     * @defaultValue 0
     */
    overheadTokens?: number;
    /**
     * The text written between the texts of two messages before they are
     * counted together.
     *
     * @defaultValue "\\n"
     */
    separator?: string;
    /**
     * Tells whether a chunk may start at this message. Return `false` for a
     * tool result, so the chunk starts at the call it answers.
     *
     * @defaultValue Rejects a message whose `role` is `"tool"` or `"function"`,
     * a message that holds a `tool_result` or `toolResult` block or a
     * `functionResponse` part, an item whose `type` ends in `_output` or is
     * `mcp_approval_response`, a `_call` item right after another one, an item
     * right after a `reasoning` item, a `_call` item that only assistant
     * messages separate from one, and any message after a call up to an item
     * that answers it by its `call_id`, `tool_use_id`, `tool_call_id`,
     * `toolCallId`, `toolUseId`, `approval_request_id` or the `id` of a
     * `functionResponse`
     */
    canStartRun?: (
        message: MessageType,
        index: number,
        messages: readonly MessageType[],
    ) => boolean;
};
