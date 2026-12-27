import type { PromptMessageType } from "../types/prompt-message.type.js";

/** Arguments of `repairToolCalls`. */
export type RepairToolCallsArgumentsType = {
    /** The message list, which may have calls without results. */
    messages: readonly PromptMessageType[];
    /**
     * The result written for a call that has none.
     *
     * @defaultValue `"Cancelled: the tool call has no result."`
     */
    missingResult?: string;
};
