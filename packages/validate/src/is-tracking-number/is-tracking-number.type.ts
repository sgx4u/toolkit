export type IsTrackingNumberArgumentsType = {
    /** The text this function reads. */
    text: string;
    /**
     * Carrier whose format and check digit `text` must pass: `ups`, `fedex`,
     * `usps`, `dhl`, `amazon` or `postal`. `postal` accepts the international
     * postal form of every country, `US` too. Matching ignores ASCII case. An
     * unknown name gives `false`. When omitted, any carrier `getParcelCarrier`
     * knows is accepted.
     *
     * @defaultValue none, so any known carrier is accepted
     */
    carrier?: string;
};
