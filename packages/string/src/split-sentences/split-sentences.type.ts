import type { LocaleType } from "../types/locale.type.js";

export type SplitSentencesArgumentsType = {
    /** The text to split into sentences. */
    text: string;
    /**
     * Locale passed to `Intl.Segmenter`. A tag `Intl` refuses is ignored.
     *
     * @defaultValue `"en"`
     */
    locale?: LocaleType;
};
