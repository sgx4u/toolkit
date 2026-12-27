import type { CommandArgumentsType } from "../run-command/run-command.type.js";

/** What to run, for `streamCommandLines`. */
export type StreamCommandLinesArgumentsType = CommandArgumentsType & {
    /**
     * The longest line, without its break, as `length` counts it: a positive
     * integer. A longer line stops the program and is an error.
     *
     * @defaultValue `1000000`
     */
    maximumLineLength?: number;
};

/** One line a program wrote. */
export type CommandLineType = {
    /** The pipe it came from. */
    source: "stdout" | "stderr";
    /** The line without its break. */
    text: string;
};
