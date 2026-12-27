import {
    embeddedIpv4Bytes,
    ipAddressInRange,
    parseIpAddress,
    parseIpRange,
} from "../utils/ip-address.util.js";
import type {
    ParsedIpAddressType,
    ParsedIpRangeType,
} from "../utils/ip-address.util.js";

/**
 * The blocks that are not globally reachable. The first three IPv6 blocks are
 * everything outside `2000::/3`.
 */
const reservedRanges: readonly string[] = [
    "0.0.0.0/8",
    "10.0.0.0/8",
    "100.64.0.0/10",
    "127.0.0.0/8",
    "169.254.0.0/16",
    "172.16.0.0/12",
    "192.0.0.0/24",
    "192.0.2.0/24",
    "192.88.99.0/24",
    "192.168.0.0/16",
    "198.18.0.0/15",
    "198.51.100.0/24",
    "203.0.113.0/24",
    "224.0.0.0/3",
    "::/3",
    "4000::/2",
    "8000::/1",
    "2001::/23",
    "2001:db8::/32",
    "3fff::/20",
];

/** The parts of those blocks that are globally reachable. */
const reachableRanges: readonly string[] = [
    "192.0.0.9/32",
    "192.0.0.10/32",
    "2001:1::1/128",
    "2001:1::2/128",
    "2001:1::3/128",
    "2001:3::/32",
    "2001:4:112::/48",
    "2001:20::/28",
    "2001:30::/28",
];

/**
 * Reports whether text is a globally reachable IPv4 or IPv6 address.
 *
 * The address forms are those `isIp` accepts. A hostname, a zone id such
 * as `%eth0`, a leading-zero IPv4 octet, a short IPv4 form and a decimal
 * IPv4 integer give `false`. Resolve a hostname first and open the
 * connection to the address this check accepted; a later lookup can
 * return a different address and skip the check.
 *
 * An address is public only when it is not in an IANA special-purpose
 * block that is not globally reachable: this-network, private-use,
 * shared address space (`100.64.0.0/10`), loopback, link-local
 * (including `169.254.169.254`), IETF protocol assignments,
 * documentation, benchmarking, multicast, reserved, limited broadcast,
 * unique-local, discard-only, and the other blocks the IANA IPv4 and
 * IPv6 special-purpose registries mark as not globally reachable.
 * IPv4 multicast `224.0.0.0/4` and IPv6 multicast `ff00::/8` are not
 * public. IPv6 addresses outside `2000::/3` are not public, except that
 * IPv4-mapped (`::ffff:0:0/96`, dotted and hexadecimal), deprecated
 * IPv4-compatible (`::/96`), NAT64 `64:ff9b::/96` and 6to4 `2002::/16`
 * addresses are judged by the IPv4 address they carry. Empty text gives
 * `false`. Nothing throws and no input is mutated.
 *
 * @example
 * isPublicIp("8.8.8.8") // true
 * isPublicIp("127.0.0.1") // false
 * isPublicIp("169.254.169.254") // false
 * isPublicIp("::ffff:127.0.0.1") // false
 * @see {@link isIp} Checks that text is an IPv4 or IPv6 address.
 * @see {@link isIpInRange} Checks whether an address sits in a CIDR range.
 * @see {@link isIpRange} Checks CIDR notation.
 */
export function isPublicIp(text: string): boolean {
    const address = parseIpAddress(text);
    if (address === undefined) return false;

    const embedded = embeddedIpv4Bytes(address.bytes);

    return isGloballyReachable(
        embedded === undefined ? address : { family: 4, bytes: embedded },
    );
}

/** The parsed blocks. They are parsed on the first call. */
let blocks:
    | { reserved: ParsedIpRangeType[]; reachable: ParsedIpRangeType[] }
    | undefined;

/** Whether an IPv4 or a plain IPv6 address is globally reachable. */
function isGloballyReachable(address: ParsedIpAddressType): boolean {
    blocks ??= {
        reserved: parseRanges(reservedRanges),
        reachable: parseRanges(reachableRanges),
    };
    const isIn = (range: ParsedIpRangeType): boolean =>
        ipAddressInRange(address, range);

    return blocks.reachable.some(isIn) || !blocks.reserved.some(isIn);
}

/** Parses CIDR ranges that are known to be valid. */
function parseRanges(ranges: readonly string[]): ParsedIpRangeType[] {
    return ranges.map((range) => parseIpRange(range) as ParsedIpRangeType);
}
