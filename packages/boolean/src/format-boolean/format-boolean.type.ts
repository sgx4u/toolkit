/**
 * The pair of English words a boolean is written as, `true` word first.
 *
 * `"true-false"` writes `true`/`false`, `"yes-no"` writes `yes`/`no`,
 * `"on-off"` writes `on`/`off`, `"enabled-disabled"` writes
 * `enabled`/`disabled`, `"y-n"` writes `y`/`n`, `"t-f"` writes `t`/`f` and
 * `"1-0"` writes `1`/`0`.
 */
export type BooleanFormatStyleType =
    | "true-false"
    | "yes-no"
    | "on-off"
    | "enabled-disabled"
    | "y-n"
    | "t-f"
    | "1-0";

/**
 * How the letters of the written word are cased.
 *
 * `"lower"` keeps the word as it is stored, `"sentence"` upper-cases its first
 * character and `"upper"` upper-cases the whole word. A script without letter
 * case, and `1`/`0`, come out unchanged.
 */
export type BooleanCapitalizationType = "lower" | "sentence" | "upper";

export type FormatBooleanArgumentsType = {
    /** The boolean to write. */
    value: boolean;
    /**
     * The pair of words to write the value as.
     *
     * @defaultValue "true-false"
     */
    style?: BooleanFormatStyleType;
    /**
     * A language tag such as `"fr"` or `"hi-IN"`. It only changes the
     * `"yes-no"` style: a known language writes its main yes or no word, and an
     * unknown language writes English, and so does `null`, which a missing
     * query parameter gives. Every other style ignores it.
     */
    locale?: string | null;
    /**
     * How the written word is cased.
     *
     * @defaultValue "lower"
     */
    capitalization?: BooleanCapitalizationType;
};
