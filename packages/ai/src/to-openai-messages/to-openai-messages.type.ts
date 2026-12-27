/** A message as OpenAI Chat Completions takes it. */
export type OpenAiMessageType = {
    /** The role OpenAI knows the message by. */
    role: string;
    /** The text, the content parts, or `null`. */
    content?: string | Record<string, unknown>[] | null;
    tool_calls?: Record<string, unknown>[];
    tool_call_id?: string;
    [field: string]: unknown;
};
