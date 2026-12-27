import { isIp } from "@sgx4u/validate";
import { readTextArguments } from "../utils/text-arguments.util.js";
import { toCount } from "../utils/count.util.js";
import type { AnonymizeIpAddressArgumentsType } from "./anonymize-ip-address.type.js";

/**
 * Sets the host bits of an IP address to zero, so that it names a network and
 * not one user.
 *
 * The call takes the address itself or one arguments object. The first 24
 * bits of an IPv4 address and the first 48 of an IPv6 address are kept by
 * default. An IPv6 result is written in the short lower-case form of RFC
 * 5952. An IPv4 address mapped into IPv6, such as `::ffff:203.0.113.42`, is
 * cut as IPv4. Text that `isIp` does not accept gives `undefined`, also an
 * address with a port, brackets or a zone, so never fall back to the text
 * itself. Nothing throws and no input is mutated.
 *
 * @example
 * anonymizeIpAddress("203.0.113.42") // "203.0.113.0"
 * anonymizeIpAddress("2001:db8:1:2::7") // "2001:db8:1::"
 * anonymizeIpAddress("::ffff:203.0.113.42") // "::ffff:203.0.113.0"
 * anonymizeIpAddress({ text: "203.0.113.42", ipv4PrefixLength: 16 })
 * // "203.0.0.0"
 * anonymizeIpAddress("203.0.113.42:443") // undefined
 * @see {@link redactText} Takes whole addresses out of a text.
 */
export function anonymizeIpAddress(
    input: string | AnonymizeIpAddressArgumentsType,
): string | undefined {
    const {
        text,
        ipv4PrefixLength = 24,
        ipv6PrefixLength = 48,
    } = readTextArguments<AnonymizeIpAddressArgumentsType>(input);
    const ipv4Length = toCount(ipv4PrefixLength, 32);
    if (isIp({ text, version: 4 })) {
        return keepBits(text.split(".").map(Number), 8, ipv4Length).join(".");
    }
    if (!isIp({ text, version: 6 })) return undefined;

    const groups = readIpv6Groups(text);
    const isMappedIpv4 =
        groups.slice(0, 5).every((group) => group === 0) &&
        groups[5] === 0xffff;
    if (!isMappedIpv4) {
        const length = toCount(ipv6PrefixLength, 128);

        return writeIpv6(keepBits(groups, 16, length));
    }

    const bytes = groups.slice(6).flatMap((group) => [group >> 8, group & 255]);

    return `::ffff:${keepBits(bytes, 8, ipv4Length).join(".")}`;
}

/** Zeroes every bit after the first `length`, in parts of `width` bits. */
function keepBits(parts: number[], width: number, length: number): number[] {
    return parts.map((part, index) => {
        const kept = Math.min(Math.max(length - index * width, 0), width);
        const dropped = 2 ** (width - kept);

        return part - (part % dropped);
    });
}

/** The eight groups of a valid IPv6 address. */
function readIpv6Groups(address: string): number[] {
    const [head = "", tail] = writeAsUrlHost(address).split("::");
    const before = head === "" ? [] : head.split(":");
    const after = tail === undefined || tail === "" ? [] : tail.split(":");
    const zeros = Array<string>(8 - before.length - after.length).fill("0");

    return [...before, ...zeros, ...after].map((group) =>
        Number.parseInt(group, 16),
    );
}

/** Writes eight groups in the short form. */
function writeIpv6(groups: number[]): string {
    return writeAsUrlHost(groups.map((group) => group.toString(16)).join(":"));
}

/** An IPv6 address as the URL standard writes it: short and in hexadecimal. */
function writeAsUrlHost(address: string): string {
    return new URL(`http://[${address}]`).hostname.slice(1, -1);
}
