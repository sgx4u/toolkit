import type { LocaleType } from "@sgx4u/string";

/** A bare string returns every phrase and uses the English stop list. */
export type ExtractKeyPhrasesArgumentsType = {
    /** The text whose key phrases are listed. */
    text: string;
    /**
     * The most phrases to return. A limit of `0` or less gives `[]`.
     * An omitted limit returns every phrase.
     */
    limit?: number;
    /**
     * Language of the stop-word list. A tag `Intl` refuses uses English. A
     * language without a list splits on punctuation and line breaks only.
     *
     * @defaultValue `"en"`
     */
    locale?: LocaleType;
};

/** One key phrase and its weight. */
export type KeyPhraseType = {
    /**
     * The phrase, as it first appears in the text, except that a run of
     * spaces or tabs between two words reads as one space.
     */
    phrase: string;
    /** A larger number is a stronger phrase. It only compares one call. */
    score: number;
};
