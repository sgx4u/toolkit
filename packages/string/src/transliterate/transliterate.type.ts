import type { LocaleType } from "../types/locale.type.js";

export type TransliterateArgumentsType = {
    /** The text to map to Latin letters. */
    text: string;
    /**
     * Locale that selects extra orthography. A German tag (`de`) maps `ä`,
     * `ö`, `ü`, and `ß` to `ae`, `oe`, `ue`, and `ss`. A tag `Intl`
     * refuses is ignored.
     *
     * @defaultValue none, so no German spelling
     */
    locale?: LocaleType;
};
