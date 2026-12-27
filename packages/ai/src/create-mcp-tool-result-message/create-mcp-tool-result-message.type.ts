import type { PromptToolCallPartType } from "../types/prompt-message.type.js";

/**
 * One block of the `content` of an MCP tool result. Which fields it holds
 * depends on `type`.
 */
export type McpContentBlockType = {
    /**
     * The kind of block: `"text"`, `"image"`, `"audio"`, `"resource_link"` or
     * `"resource"`.
     */
    type: string;
    /** The text of a `text` block. */
    text?: string;
    /** The Base64 of an `image` or `audio` block. */
    data?: string;
    /** The media type of an `image` or `audio` block, or of a linked resource. */
    mimeType?: string;
    /** The address of a `resource_link` block. */
    uri?: string;
    /** The name of a `resource_link` block. */
    name?: string;
    /** The content of a `resource` block: its `text`, or its Base64 `blob`. */
    resource?: {
        /** The address of the resource. */
        uri?: string;
        /** Its media type. */
        mimeType?: string;
        /** Its content, when it is text. */
        text?: string;
        /** Its content as Base64, when it is not text. */
        blob?: string;
    };
    /** The title of a linked resource, which is not read. */
    title?: string;
    /** The description of a linked resource, which is not read. */
    description?: string;
    /** The size of a linked resource, which is not read. */
    size?: number;
    /** Hints for the app, such as the audience, which are not read. */
    annotations?: unknown;
    /** Protocol metadata, which is not read. */
    _meta?: unknown;
};

/**
 * The result of an MCP `tools/call`, such as what `callTool` of an MCP SDK
 * returns.
 */
export type McpToolResultType = {
    /** What the tool returned, as blocks. */
    content?: readonly McpContentBlockType[];
    /** What the tool returned as a JSON value. */
    structuredContent?: unknown;
    /** `true` when the tool failed. */
    isError?: boolean;
    /**
     * Whether the call is finished. Only `"complete"` can be read.
     *
     * @defaultValue `"complete"`
     */
    resultType?: string;
    /** Protocol metadata, which is not read. */
    _meta?: unknown;
};

/** Arguments of `createMcpToolResultMessage`. */
export type CreateMcpToolResultMessageArgumentsType = {
    /**
     * The call being answered, such as a `toolCall` part or one of the
     * `toolCalls` that `readLlmResponse` gives.
     */
    toolCall: Pick<PromptToolCallPartType, "id" | "name">;
    /** What the MCP server returned for the call. */
    result: McpToolResultType;
};
