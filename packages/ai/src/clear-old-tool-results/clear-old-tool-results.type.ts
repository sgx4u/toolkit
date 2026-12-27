import type { PromptMessageType } from "../types/prompt-message.type.js";

/** Arguments of `clearOldToolResults`. */
export type ClearOldToolResultsArgumentsType = {
    /** The chat whose old tool results are cleared. */
    messages: readonly PromptMessageType[];
    /**
     * How many of the newest tool results stay, counted over all of them, also
     * those of `keepTools`. `0` keeps none.
     */
    keepLast: number;
    /**
     * The text that replaces the content of a cleared result.
     *
     * @defaultValue `"[Old tool result cleared]"`
     */
    placeholder?: string;
    /**
     * Names of tools whose results are never cleared. The name of a result is
     * its `name`, or that of the call with its id.
     *
     * @defaultValue `[]`
     */
    keepTools?: readonly string[];
};

/** What `clearOldToolResults` gives back. */
export type ClearedToolResultsType = {
    /** A new list of the same length and order. */
    messages: PromptMessageType[];
    /** How many results this call replaced. */
    clearedCount: number;
};
