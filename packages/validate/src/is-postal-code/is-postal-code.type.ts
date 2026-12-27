export type IsPostalCodeArgumentsType = {
    /** The text this function reads. */
    text: string;
    /**
     * ISO 3166-1 alpha-2 country code. Matching ignores ASCII case. An
     * unknown code gives `false`. `XK` stands for Kosovo.
     */
    country: string;
};
