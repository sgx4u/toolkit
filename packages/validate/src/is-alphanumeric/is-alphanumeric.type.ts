import type { LocaleType } from "../types/locale.type.js";

export type IsAlphanumericArgumentsType = {
    /** The text this function reads. */
    text: string;
    /**
     * `"ascii"` or a language tag. See `isAlpha`. A malformed tag is ignored.
     *
     * @defaultValue none, so a letter or digit of any script
     */
    locale?: LocaleType;
};
