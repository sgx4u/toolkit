/**
 * A parsed IPv4 or IPv6 address, as the bytes `isIp` would accept.
 *
 * `bytes` holds 4 octets for IPv4 and 16 octets for IPv6.
 */
export type ParsedIpAddressType = {
    family: 4 | 6;
    bytes: number[];
};

/**
 * A parsed CIDR range, as `isIpRange` would accept.
 *
 * Host bits of `bytes` may be set. `prefix` is 0 through 32 or 128.
 */
export type ParsedIpRangeType = {
    family: 4 | 6;
    bytes: number[];
    prefix: number;
};

/**
 * Parses text that `isIp` accepts into a family and address bytes.
 *
 * Zone ids, leading zeros in IPv4, short IPv4 forms and a decimal IPv4
 * integer give `undefined`.
 *
 * @example
 * parseIpAddress("127.0.0.1")?.family // 4
 */
export function parseIpAddress(text: string): ParsedIpAddressType | undefined {
    const ipv4Bytes = parseIpv4Bytes(text);
    if (ipv4Bytes !== undefined) return { family: 4, bytes: ipv4Bytes };

    const ipv6Bytes = parseIpv6Bytes(text);
    if (ipv6Bytes !== undefined) return { family: 6, bytes: ipv6Bytes };

    return undefined;
}

/**
 * Parses text that `isIpRange` accepts into a family, address bytes and
 * prefix length.
 *
 * Host bits may be set. A missing slash, a prefix with a leading zero and
 * a prefix outside the family give `undefined`.
 *
 * @example
 * parseIpRange("10.1.2.3/8")?.prefix // 8
 */
export function parseIpRange(text: string): ParsedIpRangeType | undefined {
    const slash = text.indexOf("/");
    if (slash <= 0 || slash !== text.lastIndexOf("/")) return undefined;

    const address = parseIpAddress(text.slice(0, slash));
    if (address === undefined) return undefined;

    const prefix = parsePlainNumber(
        text.slice(slash + 1),
        address.family === 4 ? 32 : 128,
    );
    if (prefix === undefined) return undefined;

    return { family: address.family, bytes: address.bytes, prefix };
}

/**
 * Reports whether `address` sits in `range`.
 *
 * Families must match. Host bits of the range are ignored, as `isIpRange`
 * allows them.
 *
 * @example
 * ipAddressInRange(
 *     { family: 4, bytes: [10, 1, 2, 3] },
 *     { family: 4, bytes: [10, 0, 0, 0], prefix: 8 },
 * ) // true
 */
export function ipAddressInRange(
    address: ParsedIpAddressType,
    range: ParsedIpRangeType,
): boolean {
    if (address.family !== range.family) return false;

    return prefixBitsMatch(address.bytes, range.bytes, range.prefix);
}

/**
 * Reads the IPv4 address embedded in an IPv4-mapped, IPv4-compatible,
 * NAT64 `64:ff9b::/96` or 6to4 `2002::/16` IPv6 address.
 *
 * @example
 * embeddedIpv4Bytes(parseIpAddress("::ffff:192.0.2.1")!.bytes)
 */
export function embeddedIpv4Bytes(bytes: number[]): number[] | undefined {
    if (bytes.length !== 16) return undefined;

    const network = bytes.slice(0, 12).join(".");
    const isMapped = network === "0.0.0.0.0.0.0.0.0.0.255.255";
    const isNat64 = network === "0.100.255.155.0.0.0.0.0.0.0.0";
    // The deprecated `::/96`, in which `::` and `::1` are addresses of their own.
    const isCompatible =
        network === "0.0.0.0.0.0.0.0.0.0.0.0" &&
        !/^0\.0\.0\.[01]$/.test(bytes.slice(12).join("."));
    if (isMapped || isNat64 || isCompatible) return bytes.slice(12);

    // 6to4 holds the IPv4 address right after its prefix.
    return bytes[0] === 0x20 && bytes[1] === 0x02
        ? bytes.slice(2, 6)
        : undefined;
}

/** Parses four decimal octets with no leading zero. */
function parseIpv4Bytes(text: string): number[] | undefined {
    const parts = text.split(".");
    const bytes = parts.map((part) => parsePlainNumber(part, 255));

    return parts.length === 4 && bytes.every((byte) => byte !== undefined)
        ? bytes
        : undefined;
}

/** Parses a number from 0 to `maximum`, at most 999, with no leading zero. */
function parsePlainNumber(text: string, maximum: number): number | undefined {
    if (!/^(?:0|[1-9]\d{0,2})$/.test(text)) return undefined;

    const value = Number(text);

    return value <= maximum ? value : undefined;
}

/** Parses an IPv6 address, including a trailing dotted IPv4. */
function parseIpv6Bytes(text: string): number[] | undefined {
    const sides = text.split("::");
    if (sides.length > 2) return undefined;

    const isCompressed = sides.length === 2;
    const head = parseIpv6Side(sides[0]!, !isCompressed);
    const tail = parseIpv6Side(sides[1] ?? "", true);
    if (head === undefined || tail === undefined) return undefined;

    const missing = 16 - head.length - tail.length;
    if (isCompressed ? missing <= 0 : missing !== 0) return undefined;

    return [...head, ...new Array<number>(missing).fill(0), ...tail];
}

/**
 * Parses the groups on one side of a `::`, or a whole address without one.
 * `isEnd` says that the address ends here, the only place where a dotted IPv4
 * may stand.
 */
function parseIpv6Side(text: string, isEnd: boolean): number[] | undefined {
    if (text === "") return [];

    const parts = text.split(":");
    const bytes: number[] = [];
    for (const [index, part] of parts.entries()) {
        const ipv4 =
            isEnd && index === parts.length - 1
                ? parseIpv4Bytes(part)
                : undefined;
        if (ipv4 !== undefined) {
            bytes.push(...ipv4);
        } else if (/^[\da-f]{1,4}$/i.test(part)) {
            const group = Number.parseInt(part, 16);
            bytes.push(group >> 8, group & 0xff);
        } else {
            return undefined;
        }
    }

    return bytes;
}

/** Whether the first `prefix` bits of `left` and `right` are equal. */
function prefixBitsMatch(
    left: number[],
    right: number[],
    prefix: number,
): boolean {
    const fullBytes = Math.trunc(prefix / 8);
    for (let index = 0; index < fullBytes; index += 1) {
        if (left[index] !== right[index]) return false;
    }

    const remaining = prefix % 8;
    if (remaining === 0) return true;

    const mask = (0xff << (8 - remaining)) & 0xff;

    return ((left[fullBytes] ?? 0) & mask) === ((right[fullBytes] ?? 0) & mask);
}
