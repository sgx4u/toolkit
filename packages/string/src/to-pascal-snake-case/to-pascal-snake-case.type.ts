import type { LocaleType } from "../types/locale.type.js";

export type ToPascalSnakeCaseArgumentsType = {
    /** The text to convert. */
    text: string;
    /**
     * A language tag such as `"tr"` or `"en-GB"`, or a list of them. A
     * malformed tag is ignored and the locale-independent rules apply.
     */
    locale?: LocaleType;
    /**
     * When `true`, an acronym such as `ID` stays uppercase.
     *
     * @defaultValue false
     */
    keepConsecutiveUppercase?: boolean;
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
