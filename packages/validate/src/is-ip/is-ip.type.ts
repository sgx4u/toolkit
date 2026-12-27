/**
 * Which IP version `isIp` accepts.
 *
 * `"any"` allows IPv4 and IPv6.
 */
export type IpVersionType = 4 | 6 | "any";

export type IsIpArgumentsType = {
    /** The text this function reads. */
    text: string;
    /**
     * Address version to accept.
     *
     * @defaultValue `"any"`
     */
    version?: IpVersionType;
};
