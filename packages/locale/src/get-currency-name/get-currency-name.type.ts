/** Arguments of `getCurrencyName`. */
export type GetCurrencyNameArgumentsType = {
    /** A code of the currency that `getCurrency` reads. */
    currency: string;
    /**
     * BCP 47 locale to name it in.
     *
     * @defaultValue the English name of the data
     */
    locale?: string;
};
