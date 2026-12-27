import type { LocaleType } from "../types/locale.type.js";
import type { TitleCaseStyleType } from "../types/title-case-style.type.js";

export type ToTitleCaseArgumentsType = {
    /** The text to convert. */
    text: string;
    /**
     * A language tag such as `"tr"` or `"en-GB"`, or a list of them. A
     * malformed tag is ignored and the locale-independent rules apply.
     */
    locale?: LocaleType;
    /**
     * Which small-word list to use when `smallWords` is omitted.
     *
     * @defaultValue "capitalize-every-word"
     */
    style?: TitleCaseStyleType;
    /**
     * Small words kept lowercase, except at the ends and at the start of a
     * hyphenated word.
     *
     * @defaultValue The small-word list for `style`.
     */
    smallWords?: readonly string[];
    /**
     * When `true`, a word with a capital after its first letter, such as
     * `iPhone` or `NASA`, stays as written, and words are split at spaces
     * and punctuation only.
     *
     * @defaultValue false
     */
    keepCapitals?: boolean;
};
