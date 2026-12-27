import type { LocaleType } from "../types/locale.type.js";

export type SlugifyTransliteratedArgumentsType = {
    /** The text this function reads. */
    text: string;
    /**
     * Locale passed to transliteration and to lowercase. A German tag maps
     * umlauts to two-letter spellings before the slug is built. A tag
     * `Intl` refuses is ignored.
     *
     * @defaultValue none, so locale-independent lowercase and no German spelling
     */
    locale?: LocaleType;
    /**
     * Text inserted between letter and digit runs. An empty separator
     * joins the runs with nothing between them.
     *
     * @defaultValue `"-"`
     */
    separator?: string;
    /**
     * When `true`, the slug is lowercased.
     *
     * @defaultValue true
     */
    lowerCase?: boolean;
};
