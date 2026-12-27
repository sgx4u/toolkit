/** Arguments of `getCountryName`. */
export type GetCountryNameArgumentsType = {
    /** A code of the country that `getCountry` reads. */
    country: string;
    /**
     * BCP 47 locale to name it in.
     *
     * @defaultValue the English name of the data
     */
    locale?: string;
};
