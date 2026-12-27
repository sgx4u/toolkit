export type AnonymizeIpAddressArgumentsType = {
    /** The IPv4 or IPv6 address. */
    text: string;
    /**
     * Leading bits of an IPv4 address that are kept, from 0 to 32. A fraction
     * is cut, `NaN` and a negative number keep none, and a larger number
     * keeps all.
     *
     * @defaultValue 24
     */
    ipv4PrefixLength?: number;
    /**
     * Leading bits of an IPv6 address that are kept, from 0 to 128, read like
     * `ipv4PrefixLength`.
     *
     * @defaultValue 48
     */
    ipv6PrefixLength?: number;
};
