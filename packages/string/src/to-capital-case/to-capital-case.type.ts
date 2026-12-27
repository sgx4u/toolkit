import type { LocaleType } from "../types/locale.type.js";

export type ToCapitalCaseArgumentsType = {
    /** The text to convert. */
    text: string;
    /**
     * A language tag such as `"tr"` or `"en-GB"`, or a list of them. A
     * malformed tag is ignored and the locale-independent rules apply.
     */
    locale?: LocaleType;
    /**
     * When `true`, a word with a capital after its first letter, such as
     * `iPhone` or `NASA`, stays as written, and words are split at spaces
     * and punctuation only.
     *
     * @defaultValue false
     */
    keepCapitals?: boolean;
};
