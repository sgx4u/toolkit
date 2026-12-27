/** The two-letter code of a continent in `CONTINENTS`. */
export type ContinentCodeType = "AF" | "AN" | "AS" | "EU" | "NA" | "OC" | "SA";

/** One continent. */
export type ContinentType = {
    /** Two-letter code. */
    readonly code: ContinentCodeType;
    /** English name. */
    readonly name: string;
};

/** Arguments of `listCountries`. */
export type ListCountriesArgumentsType = {
    /**
     * Keeps the countries of one continent.
     *
     * @defaultValue every continent
     */
    continent?: ContinentCodeType;
    /**
     * BCP 47 locale whose names set the order.
     *
     * @defaultValue English
     */
    locale?: string;
};
