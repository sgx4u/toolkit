import type { LocaleType } from "../types/locale.type.js";

export type SwapCaseArgumentsType = {
    /** The text whose cased characters are swapped. */
    text: string;
    /**
     * A language tag such as `"tr"` or `"en-GB"`, or a list of them. A
     * malformed tag is ignored and the locale-independent rules apply.
     */
    locale?: LocaleType;
};
