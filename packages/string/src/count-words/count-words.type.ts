import type { LocaleType } from "../types/locale.type.js";

export type CountWordsArgumentsType = {
    /** The text whose words are counted. An empty string returns `0`. */
    text: string;
    /**
     * Locale passed to `Intl.Segmenter`. A tag `Intl` refuses is ignored.
     *
     * @defaultValue `"en"`
     */
    locale?: LocaleType;
};
