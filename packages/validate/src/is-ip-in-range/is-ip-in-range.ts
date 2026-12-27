import {
    ipAddressInRange,
    parseIpAddress,
    parseIpRange,
} from "../utils/ip-address.util.js";
import type { IsIpInRangeArgumentsType } from "./is-ip-in-range.type.js";

/**
 * Reports whether an IP address sits in a CIDR range, or in any of
 * several.
 *
 * The call takes one arguments object, because `text` and `range` are
 * both required. Address and range forms are those `isIp` and
 * `isIpRange` accept, so host bits in the range may be set. `/0`, `/32`
 * and `/128` match as those prefixes describe. An address of the other
 * family is not in the range. An IPv4-mapped IPv6 address is IPv6: it
 * is not in an IPv4 range, and an IPv4 address is not in an IPv6 range.
 * An invalid address, an invalid range, an empty list of ranges and
 * empty text give `false`. Nothing throws and no input is mutated.
 *
 * @example
 * isIpInRange({ text: "10.1.2.3", range: "10.0.0.0/8" }) // true
 * isIpInRange({ text: "10.1.2.3", range: ["192.168.0.0/16", "10.0.0.0/8"] }) // true
 * isIpInRange({ text: "::1", range: "10.0.0.0/8" }) // false
 * isIpInRange({ text: "::ffff:10.1.2.3", range: "10.0.0.0/8" }) // false
 * @see {@link isIp} Checks that text is an IPv4 or IPv6 address.
 * @see {@link isIpRange} Checks CIDR notation.
 * @see {@link isPublicIp} Checks that an address is globally reachable.
 */
export function isIpInRange({
    text,
    range,
}: IsIpInRangeArgumentsType): boolean {
    const address = parseIpAddress(text);
    if (address === undefined) return false;

    return [range].flat().some((rangeText) => {
        const parsed = parseIpRange(rangeText);

        return parsed !== undefined && ipAddressInRange(address, parsed);
    });
}
