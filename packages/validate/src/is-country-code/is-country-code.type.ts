/**
 * Which ISO 3166-1 form `isCountryCode` accepts.
 *
 * `"either"` allows alpha-2 and alpha-3.
 */
export type CountryCodeFormatType = "alpha-2" | "alpha-3" | "either";
export type IsCountryCodeArgumentsType = {
    /** The text this function reads. */
    text: string;
    /**
     * Which form to accept.
     *
     * @defaultValue `"either"`
     */
    format?: CountryCodeFormatType;
    /**
     * Also accept Kosovo's `XK` and `XKX`. ISO 3166-1 does not assign them,
     * but the European Union and many address forms use them.
     *
     * @defaultValue `false`
     */
    allowKosovo?: boolean;
};
