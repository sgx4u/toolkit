export type SplitOnceFromType = "start" | "end";

export type SplitOnceArgumentsType = {
    /** Text to split. */
    text: string;
    /**
     * The literal separator. An empty separator gives `undefined`.
     */
    separator: string;
    /**
     * `"start"` uses the first match. `"end"` uses the last.
     *
     * @defaultValue `"start"`
     */
    from?: SplitOnceFromType;
};
