/**
 * The character between the six pairs of a MAC address that `isMacAddress`
 * accepts: `aa:bb:cc:dd:ee:ff`, `aa-bb-cc-dd-ee-ff` or `aa.bb.cc.dd.ee.ff`.
 */
export type MacAddressDelimiterType = ":" | "-" | ".";
export type IsMacAddressArgumentsType = {
    /** The text this function reads. */
    text: string;
    /**
     * The character between the pairs.
     *
     * @defaultValue `":"`
     */
    delimiter?: MacAddressDelimiterType;
};
