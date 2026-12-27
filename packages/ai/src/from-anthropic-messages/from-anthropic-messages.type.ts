/** The chat of a Messages API request. */
export type FromAnthropicMessagesArgumentsType = {
    /** The `system` field: a string or a list of text blocks. */
    system?: string | readonly object[];
    /** The `messages` field. */
    messages: readonly object[];
};
