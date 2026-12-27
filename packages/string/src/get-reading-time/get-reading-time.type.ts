import type { LocaleType } from "../types/locale.type.js";

export type GetReadingTimeArgumentsType = {
    /** The text this function reads. */
    text: string;
    /**
     * Words read in one minute. A value that is not a finite number
     * greater than 0 uses the default.
     *
     * @defaultValue 200
     */
    wordsPerMinute?: number;
    /**
     * Locale passed to `Intl.Segmenter` to count the words. A tag `Intl`
     * refuses is ignored.
     *
     * @defaultValue `"en"`
     */
    locale?: LocaleType;
};
