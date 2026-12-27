export type GetFormattedCaretArgumentsType = {
    /** The text before it was formatted, such as the value of an input after a key press. */
    text: string;
    /**
     * The caret position in `text`, in code units, as `selectionStart` gives
     * it. `NaN` and a negative number are `0`, and a fraction is cut to a
     * whole number.
     */
    caret: number;
    /** The formatted form of `text`. */
    formatted: string;
    /**
     * Whether a character of the typed text is one the formatter keeps. It is
     * called with one grapheme, of `text` and of `formatted`.
     *
     * @defaultValue Letters and digits of any script.
     */
    isKept?: (character: string) => boolean;
};
