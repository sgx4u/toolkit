/** Arguments of `getLanguageName`. */
export type GetLanguageNameArgumentsType = {
    /** A code of the language that `getLanguage` reads. */
    language: string;
    /**
     * BCP 47 locale to name it in.
     *
     * @defaultValue the English name of the data
     */
    locale?: string;
};
