import type { TruncationLocationType } from "../types/truncation-location.type.js";

export type TruncateToDisplayWidthArgumentsType = {
    /** The text to shorten. */
    text: string;
    /** The maximum display width of the result. */
    maximumWidth: number;
    /**
     * Text that marks the cut. Its display width counts.
     *
     * @defaultValue `"\u2026"`
     */
    omission?: string;
    /**
     * `"end"`, `"start"`, or `"middle"`.
     *
     * @defaultValue `"end"`
     */
    location?: TruncationLocationType;
};
