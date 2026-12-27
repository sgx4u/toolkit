/** One item of the `input` list of the OpenAI Responses API. */
export type OpenAiResponsesItemType = {
    /** The kind of item. A message has none. */
    type?: string;
    /** Who wrote a message. */
    role?: "system" | "developer" | "user" | "assistant";
    [field: string]: unknown;
};

/** The two fields of a Responses request that hold the conversation. */
export type OpenAiResponsesInputType = {
    /** The system messages at the start, when there are any. */
    instructions?: string;
    /** The rest of the conversation. */
    input: OpenAiResponsesItemType[];
};
