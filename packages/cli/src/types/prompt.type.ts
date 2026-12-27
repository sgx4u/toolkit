import type { TerminalArgumentsType } from "./terminal.type.js";

/** What every prompt takes. */
export type PromptArgumentsType = TerminalArgumentsType & {
    /**
     * The question. ANSI codes and control characters are removed, and line
     * breaks and tabs become spaces.
     */
    question: string;
    /**
     * Ends the prompt with the reason `"aborted"`. For a time limit, give
     * `AbortSignal.timeout(milliseconds)`.
     */
    signal?: AbortSignal;
};

/** How a prompt ends: with an answer, or with the reason there is none. */
export type PromptResultType<Value> =
    | { success: true; value: Value }
    | {
          success: false;
          reason: "cancelled" | "aborted" | "notInteractive" | "inputEnded";
          message: string;
      };

/**
 * Checks an answer. `undefined` accepts it, and a text is the error shown
 * below the field, where an empty text stands for
 * `This answer is not valid`.
 */
export type ValidateType<Value> = (
    value: Value,
) => string | undefined | Promise<string | undefined>;

/** One choice of a list. */
export type PromptOptionType<Value> = {
    /** What the answer holds when this option is chosen. */
    value: Value;
    /** What the list shows. */
    label: string;
    /** A short note shown after the label, in brackets. */
    hint?: string;
};
