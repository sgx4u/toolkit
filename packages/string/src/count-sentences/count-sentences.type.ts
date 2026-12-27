import type { LocaleType } from "../types/locale.type.js";

export type CountSentencesArgumentsType = {
    /** The text whose sentences are counted. */
    text: string;
    /**
     * Locale passed to `Intl.Segmenter`. A tag `Intl` refuses is ignored.
     *
     * @defaultValue `"en"`
     */
    locale?: LocaleType;
};
