import type { LocaleType } from "../types/locale.type.js";

export type IsAlphaArgumentsType = {
    /** The text this function reads. */
    text: string;
    /**
     * `"ascii"` allows only `A-Z` and `a-z`. A language tag limits letters
     * to that language's usual script. A malformed tag is ignored.
     *
     * @defaultValue none, so a letter of any script
     */
    locale?: LocaleType;
};
