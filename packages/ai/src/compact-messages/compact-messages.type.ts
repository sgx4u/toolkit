import type { MessageTokenOptionsType } from "../count-message-tokens/count-message-tokens.type.js";
import type { PromptMessageType } from "../types/prompt-message.type.js";

/** Arguments of `compactMessages`. */
export type CompactMessagesArgumentsType = MessageTokenOptionsType & {
    /** The chat to shorten. */
    messages: readonly PromptMessageType[];
    /** The most tokens the result may count. */
    maxTokens: number;
    /**
     * Writes the text that stands for the messages being removed, such as a
     * call to a model.
     */
    summarize: (messages: PromptMessageType[]) => string | Promise<string>;
    /**
     * The room kept for the text of the summary.
     *
     * @defaultValue a quarter of `maxTokens`, rounded down
     */
    summaryTokens?: number;
};
