/** The chat apps whose markup can be written. */
export type ChatFormatType = "slack" | "telegram" | "whatsapp";

export type ConvertMarkdownForChatArgumentsType = {
    /** The Markdown document, such as a model reply or release notes. */
    markdown: string;
    /**
     * The markup to write: `"slack"` for mrkdwn, `"telegram"` for the
     * MarkdownV2 parse mode, `"whatsapp"` for WhatsApp formatting.
     */
    format: ChatFormatType;
};
