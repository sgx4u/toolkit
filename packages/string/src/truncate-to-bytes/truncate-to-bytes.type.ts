export type TruncateToBytesArgumentsType = {
    /** The text to shorten. */
    text: string;
    /** The maximum UTF-8 size of the result. */
    maximumBytes: number;
    /**
     * Text that marks the cut, measured in UTF-8 bytes.
     *
     * @defaultValue `"\u2026"`
     */
    omission?: string;
};
