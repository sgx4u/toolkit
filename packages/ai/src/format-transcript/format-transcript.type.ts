import type { PromptMessageType } from "../types/prompt-message.type.js";

/** What `formatTranscript` writes. */
export type FormatTranscriptArgumentsType = {
    /** The chat, oldest first. */
    messages: readonly PromptMessageType[];
    /**
     * Whether the text of reasoning parts is written.
     *
     * @defaultValue `false`
     */
    includeReasoning?: boolean;
};
