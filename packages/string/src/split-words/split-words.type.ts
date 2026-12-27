export type SplitWordsArgumentsType = {
    /** The text to split. */
    text: string;
    /**
     * When `true`, a number and the letters next to it stay in one word,
     * also across spaces and punctuation, so `plan b 2 go` is `plan` and
     * `b2go`. Two numbers that a space or punctuation parts stay apart,
     * and a capital after a number still starts a word.
     *
     * @defaultValue false
     */
    mergeAmbiguousCharacters?: boolean;
};
