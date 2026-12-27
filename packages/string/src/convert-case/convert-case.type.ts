import type { CaseNameType } from "../types/case-name.type.js";
import type { LocaleType } from "../types/locale.type.js";
import type { TitleCaseStyleType } from "../types/title-case-style.type.js";

export type ConvertCaseArgumentsType = {
    /** The text to convert. */
    text: string;
    /** The case to convert to. */
    case: CaseNameType;
    /**
     * A language tag such as `"tr"` or `"en-GB"`, or a list of them. A
     * malformed tag is ignored and the locale-independent rules apply.
     */
    locale?: LocaleType;
    /**
     * When `true`, an acronym such as `ID` stays uppercase in camel, pascal,
     * train, and pascal-snake.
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
    /**
     * Title-case style. Used when `case` is `"title"`.
     *
     * @defaultValue "capitalize-every-word"
     */
    style?: TitleCaseStyleType;
    /**
     * Title-case small words. Used when `case` is `"title"`.
     *
     * @defaultValue The small-word list for `style`.
     */
    smallWords?: readonly string[];
    /**
     * When `true`, a word with a capital after its first letter, such as
     * `iPhone` or `NASA`, stays as written, and words are split at spaces
     * and punctuation only. Used when `case` is `"title"` or `"capital"`.
     *
     * @defaultValue false
     */
    keepCapitals?: boolean;
};
