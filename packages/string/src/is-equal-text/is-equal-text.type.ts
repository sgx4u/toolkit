import type { LocaleType } from "../types/locale.type.js";

/** Two texts are equal after Unicode normalization unless an option loosens that. */
export type IsEqualTextArgumentsType = {
    /** The first text. */
    first: string;
    /** The second text. */
    second: string;
    /**
     * When `true`, letter case is ignored with the rules of `locale`.
     *
     * @defaultValue false
     */
    ignoreCase?: boolean;
    /**
     * When `true`, Latin diacritics are ignored.
     *
     * @defaultValue false
     */
    ignoreDiacritics?: boolean;
    /**
     * Locale used when `ignoreCase` is `true`. A tag `Intl` refuses is
     * ignored.
     */
    locale?: LocaleType;
};
