import { ipv4, ipv6 } from "zod/mini";
import type { ZodMiniIPv4, ZodMiniIPv6 } from "zod/mini";
import { readTextArguments } from "../utils/arguments.util.js";
import type { IsIpArgumentsType } from "./is-ip.type.js";

let ipv4Schema: ZodMiniIPv4 | undefined;
let ipv6Schema: ZodMiniIPv6 | undefined;

/**
 * Reports whether text is an IPv4 or IPv6 address, by the rules of Zod's
 * `ipv4` and `ipv6`.
 *
 * The call takes the text itself or one arguments object. The answer is the
 * one `z.ipv4()` or `z.ipv6()` gives, so it agrees with a Zod schema in the
 * same application. `version` defaults to `"any"`, and `4` and `6` keep one
 * family. IPv4 is four numbers from 0 through 255 with no leading zero.
 * IPv6 allows one `::`. A zone such as `%eth0`, empty text and any other
 * shape give `false`. Nothing throws and no input is mutated.
 *
 * @example
 * isIp("127.0.0.1") // true
 * isIp("::1") // true
 * isIp({ text: "::1", version: 4 }) // false
 * isIp("01.2.3.4") // false
 * @see {@link isIpRange} Checks CIDR notation.
 * @see {@link isIpInRange} Checks whether an address sits in a CIDR range.
 * @see {@link isPublicIp} Checks that an address is globally reachable.
 * @see {@link isUrl} Checks a URL, which may carry an IP host.
 */
export function isIp(input: string | IsIpArgumentsType): boolean {
    const { text, version = "any" } =
        readTextArguments<IsIpArgumentsType>(input);
    if (version === 4) return matchesIpv4(text);
    if (version === 6) return matchesIpv6(text);

    return matchesIpv4(text) || matchesIpv6(text);
}

/** Whether `text` passes Zod's `ipv4`. */
function matchesIpv4(text: string): boolean {
    ipv4Schema ??= ipv4();

    return ipv4Schema.safeParse(text).success;
}

/** Whether `text` passes Zod's `ipv6`. */
function matchesIpv6(text: string): boolean {
    ipv6Schema ??= ipv6();

    return ipv6Schema.safeParse(text).success;
}
