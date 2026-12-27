/** Arguments of `formatAddress`. */
export type FormatAddressArgumentsType = {
    /**
     * The ISO 3166-1 alpha-2 code of the country, in any letter case. An
     * unknown one, such as `UK` for `GB`, gives a common order: name,
     * organization, street, then city, region and postal code on one line.
     */
    country: string;
    /** The person the mail is for. */
    recipient?: string;
    /** The company. */
    organization?: string;
    /** The street with the number, one or more lines. */
    street?: string;
    /** A part of a city, such as a suburb or a neighborhood. */
    district?: string;
    /** The city, town or village. */
    city?: string;
    /**
     * The state, province or prefecture, as the country writes it on mail:
     * `CA` in the United States and `MI` in Italy, but `Maharashtra` in India.
     */
    region?: string;
    /** The postal code, written as given. */
    postalCode?: string;
    /** The CEDEX of a French company, or the like. */
    sortingCode?: string;
    /**
     * The name of the country, for mail from abroad. `getCountryName` gives
     * it. It is the last line, or the first line of an address that starts
     * with its largest part, as one in Japanese does.
     */
    countryName?: string;
    /**
     * Whether the address is in Latin letters. China, Japan and a few other
     * countries then write it the other way round.
     *
     * @defaultValue `true` when no field holds a letter of another script
     */
    isLatin?: boolean;
    /**
     * What stands between the lines, such as `", "` for one line.
     *
     * @defaultValue `"\n"`
     */
    separator?: string;
};
