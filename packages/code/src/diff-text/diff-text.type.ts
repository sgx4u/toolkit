/**
 * How `diffText` splits each text before it compares.
 *
 * `"line"` keeps each line ending with its line. `"word"` follows the word
 * rules of `Intl.Segmenter`, which keep `obj.name` as one word.
 * `"grapheme"` compares what a reader sees as one character.
 */
export type DiffTextUnitType = "line" | "word" | "grapheme";

/** Whether a part is shared, only in `second`, or only in `first`. */
export type DiffTextPartKindType = "equal" | "insert" | "delete";

/**
 * One run of the comparison, in order.
 *
 * Joining every `equal` and `delete` text gives `first`. Joining every
 * `equal` and `insert` text gives `second`.
 */
export type DiffTextPartType = {
    /** The kind of run. */
    type: DiffTextPartKindType;
    /** The text of the run, taken from the matching input. */
    text: string;
};

export type DiffTextArgumentsType = {
    /** The text on the left of the comparison. */
    first: string;
    /** The text on the right of the comparison. */
    second: string;
    /**
     * The tokens that are compared.
     *
     * @defaultValue `"word"`
     */
    unit?: DiffTextUnitType;
};
