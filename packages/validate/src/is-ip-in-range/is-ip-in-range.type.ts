export type IsIpInRangeArgumentsType = {
    /** The address this function reads. */
    text: string;
    /**
     * One CIDR range, or several. Host bits may be set, as `isIpRange`
     * allows. An address of the other family is not in the range. An
     * IPv4-mapped IPv6 address is IPv6, so it is not in an IPv4 range.
     */
    range: string | string[];
};
