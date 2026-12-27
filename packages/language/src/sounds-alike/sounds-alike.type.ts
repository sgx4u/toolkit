/** Which phonetic code {@link soundsAlike} compares. */
export type SoundsAlikeAlgorithmType =
    "soundex" | "metaphone" | "double-metaphone";

/** Arguments of {@link soundsAlike}. */
export type SoundsAlikeArgumentsType = {
    /** The first text. */
    first: string;
    /** The second text. */
    second: string;
    /**
     * Which code to compare.
     *
     * `"double-metaphone"` matches when any of the four codes are equal.
     *
     * @defaultValue `"double-metaphone"`
     */
    algorithm?: SoundsAlikeAlgorithmType;
};
