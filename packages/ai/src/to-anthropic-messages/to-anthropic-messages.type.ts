/** A content block of Anthropic's Messages API. */
export type AnthropicBlockType = { type: string; [field: string]: unknown };

/** A message as Anthropic's Messages API takes it. */
export type AnthropicMessageType = {
    /** Who wrote the message. */
    role: "user" | "assistant";
    /** The text, or the content blocks. */
    content: string | AnthropicBlockType[];
    [field: string]: unknown;
};

/** The parts of a Messages API request that hold the chat. */
export type AnthropicRequestType = {
    /** The system text, absent when the list has none. */
    system?: string | AnthropicBlockType[];
    /** The chat, without the system text. */
    messages: AnthropicMessageType[];
};
