import type { TerminalArgumentsType } from "../types/terminal.type.js";

export type CreateSpinnerArgumentsType = Omit<
    TerminalArgumentsType,
    "input"
> & {
    /**
     * What is being done. ANSI codes and control characters are removed, and
     * line breaks and tabs become spaces, here and in every text of the
     * spinner.
     */
    text: string;
};

/** A running spinner. After it has ended, every call does nothing. */
export type SpinnerType = {
    /** Changes the text of the spinner. */
    update(text: string): void;
    /** Writes a line that stays, above the spinner. */
    log(text: string): void;
    /** Ends with `√` and the text, or the current text. */
    succeed(text?: string): void;
    /** Ends with `×` and the text, or the current text. */
    fail(text?: string): void;
    /** Ends without a last line. */
    stop(): void;
};
