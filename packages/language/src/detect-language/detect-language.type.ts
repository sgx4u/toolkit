/** A bare string can be in any language that can be detected. */
export type DetectLanguageArgumentsType = {
    /** The text to read. */
    text: string;
    /**
     * The languages the text can be in, as BCP 47 tags, such as the ones an
     * app is translated into. The others are not counted, so a short text is
     * told apart more often. An answer is always one of the list, also for a
     * text in another language. A region is ignored, so `en-US` is `en`, and
     * `nb`, `nn`, `iw` and `fil` are read as `no`, `no`, `he` and `tl`.
     *
     * @defaultValue every language that can be detected
     */
    languages?: readonly string[];
};

/** A language guess for a text. */
export type DetectLanguageResultType = {
    /**
     * How far the score of the guess is ahead of the next language, above 0
     * and at most 1. Two close languages, such as Danish and Norwegian, give a low
     * value also when the guess is right. A script that names one language
     * gives `1`.
     */
    confidence: number;
    /** BCP 47 tag of the language, without a script or a region. */
    language: string;
};
