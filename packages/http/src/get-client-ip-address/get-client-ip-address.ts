import { parseForwardedHeader } from "../parse-forwarded-header/parse-forwarded-header.js";
import { createHeaderReader } from "../utils/header-source.util.js";
import type { GetClientIpAddressArgumentsType } from "./get-client-ip-address.type.js";

/**
 * Returns the IP address of the client, as your own proxies report it.
 *
 * Each proxy adds the address it received the request from at the end of the
 * header, so with `trustedProxyCount` proxies the client is that many entries
 * from the end. What a client puts in front is not looked at. A port and the
 * `[` `]` of IPv6 are removed. It gives `undefined` when the header is missing
 * or has fewer entries, when the entry is not an IP address, such as
 * `unknown`, and when `trustedProxyCount` is not a whole number of 1 or more.
 * With no proxy, use the address of the connection. Nothing throws.
 *
 * @example
 * getClientIpAddress({ headers: { "x-forwarded-for": "6.6.6.6, 203.0.113.7" }, trustedProxyCount: 1 }) // "203.0.113.7"
 * getClientIpAddress({ headers: { forwarded: 'for="[2001:db8::1]:80"' }, trustedProxyCount: 1, headerName: "forwarded" }) // "2001:db8::1"
 * getClientIpAddress({ headers: {}, trustedProxyCount: 1 }) // undefined
 * @see {@link parseForwardedHeader} Reads every hop.
 */
export function getClientIpAddress({
    headers,
    trustedProxyCount,
    headerName = "x-forwarded-for",
}: GetClientIpAddressArgumentsType): string | undefined {
    const value = createHeaderReader(headers)(headerName);
    if (value === undefined) return undefined;
    if (!Number.isSafeInteger(trustedProxyCount) || trustedProxyCount < 1) {
        return undefined;
    }

    const addresses =
        headerName === "forwarded"
            ? parseForwardedHeader(value).map((hop) => hop.for ?? "")
            : value.split(",");
    const address = addresses[addresses.length - trustedProxyCount];

    return address === undefined ? undefined : readAddress(address.trim());
}

/** The IP address of an entry, without its port, or `undefined`. */
function readAddress(text: string): string | undefined {
    const bracketed = /^\[([^\]]*)\](?::\d{1,5})?$/.exec(text);
    if (bracketed !== null) return readIpv6(bracketed[1]!);

    const ipv4 = /^((?:\d{1,3}\.){3}\d{1,3})(?::\d{1,5})?$/.exec(text)?.[1];
    if (ipv4 !== undefined) {
        return ipv4.split(".").every((part) => Number(part) <= 255)
            ? ipv4
            : undefined;
    }

    return readIpv6(text);
}

/** `text` when it is an IPv6 address, else `undefined`. */
function readIpv6(text: string): string | undefined {
    // The URL parser knows every written form of IPv6.
    return /^[0-9A-Fa-f.]*:[0-9A-Fa-f:.]*$/.test(text) &&
        URL.canParse(`http://[${text}]`)
        ? text
        : undefined;
}
