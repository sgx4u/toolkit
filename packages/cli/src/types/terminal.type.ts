/**
 * A stream that keys are read from, such as `process.stdin`. A test can pass
 * a `PassThrough` with these optional members.
 */
export type PromptInputType = NodeJS.ReadableStream & {
    isTTY?: boolean;
    isRaw?: boolean;
    setRawMode?(mode: boolean): unknown;
};

/** A stream that is drawn on, such as `process.stderr`. */
export type TerminalOutputType = NodeJS.WritableStream & {
    isTTY?: boolean;
    columns?: number;
    rows?: number;
};

/** The streams that prompts, the spinner and the progress bar take. */
export type TerminalArgumentsType = {
    /**
     * Where the keys of a prompt come from.
     *
     * @defaultValue `process.stdin`
     */
    input?: PromptInputType;
    /**
     * Where prompts, the spinner and the progress bar are drawn.
     *
     * @defaultValue `process.stderr`
     */
    output?: TerminalOutputType;
    /**
     * Whether a person can be asked and rows can be redrawn.
     *
     * @defaultValue detected: the streams are terminals (`input` counts for a
     * prompt only), `TERM` is not `dumb`, and `CI` is unset, empty, `0` or
     * `false`
     */
    isInteractive?: boolean;
};
