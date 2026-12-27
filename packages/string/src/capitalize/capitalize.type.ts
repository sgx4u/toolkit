import type { LocaleType } from "../types/locale.type.js";

export type CapitalizeArgumentsType = {
    /** The text whose first grapheme is upper-cased. */
    text: string;
    /**
     * A language tag such as `"tr"` or `"en-GB"`, or a list of them. A
     * malformed tag is ignored and the locale-independent rules apply.
     */
    locale?: LocaleType;
    /**
     * Lower-case everything after the first grapheme.
     *
     * @defaultValue true
     */
    restToLowerCase?: boolean;
};
