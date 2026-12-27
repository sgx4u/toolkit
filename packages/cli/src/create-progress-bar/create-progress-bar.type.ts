import type { TerminalArgumentsType } from "../types/terminal.type.js";

export type CreateProgressBarArgumentsType = Omit<
    TerminalArgumentsType,
    "input"
> & {
    /**
     * What is being done. ANSI codes and control characters are removed, and
     * line breaks and tabs become spaces, here and in every text of the bar.
     */
    text: string;
    /** The amount of all the work, such as files or bytes, 0 or more. */
    total: number;
    /**
     * Writes an amount, such as `formatBytes` of `@sgx4u/number`.
     *
     * @defaultValue the number as it is
     */
    formatValue?: (value: number) => string;
};

/** A running progress bar. After it has ended, no call writes anything. */
export type ProgressBarType = {
    /** Sets how much is done, the text, or the total when it has changed. */
    update(change: { value?: number; text?: string; total?: number }): void;
    /** Adds to how much is done, 1 unless you say more. */
    increment(amount?: number): void;
    /** Writes a line that stays, above the bar. */
    log(text: string): void;
    /** Ends with `√` and the text, or the current text and amounts. */
    succeed(text?: string): void;
    /** Ends with `×` and the text, or the current text and amounts. */
    fail(text?: string): void;
    /** Ends without a last line. */
    stop(): void;
};
