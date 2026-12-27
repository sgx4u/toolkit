import type { LocaleType } from "@sgx4u/string";

/** A bare string uses the English stop-word list. */
export type RemoveStopWordsArgumentsType = {
    /** The text whose stop words are removed. */
    text: string;
    /**
     * Language of the stop-word list. A tag `Intl` refuses uses English.
     * A language without a list removes nothing. The lists are `da`, `de`,
     * `en`, `es`, `fi`, `fr`, `ga`, `hi`, `hu`, `id`, `it`, `nl`, `no`, `pt`,
     * `ru`, `st`, `sv` and `uk`.
     *
     * @defaultValue `"en"`
     */
    locale?: LocaleType;
};
