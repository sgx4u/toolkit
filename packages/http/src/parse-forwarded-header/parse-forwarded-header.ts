import { readParameters } from "../utils/header-text.util.js";
import type { ForwardedEntryType } from "./parse-forwarded-header.type.js";

/**
 * Reads the hops of a `Forwarded` header (RFC 7239), the client's end first.
 *
 * Each comma starts a new hop, also inside quotes, so a stray quote that a
 * client sends cannot hide the hops that proxies add. A hop with nothing that
 * can be read is kept as `{}`, so the positions stay right. Quoted values are
 * unquoted. Empty text returns `[]`. Anyone can write the header, so trust only
 * the hops your own proxies added. Nothing throws.
 * Unlike `forwarded-parse`, a bad hop is not an error.
 *
 * @example
 * parseForwardedHeader('for="[2001:db8::1]:4711";proto=https, for=10.0.0.2')
 * // [{ for: "[2001:db8::1]:4711", proto: "https" }, { for: "10.0.0.2" }]
 * @see {@link getClientIpAddress} Returns the address of the client.
 */
export function parseForwardedHeader(header: string): ForwardedEntryType[] {
    if (header.trim() === "") return [];

    return header.split(",").map((hop) => {
        const parameters = readParameters(hop.split(";"));
        const entry: ForwardedEntryType = {};
        for (const name of ["for", "by", "host", "proto"] as const) {
            const value = parameters[name];
            if (value === undefined || value === "") continue;
            entry[name] = name === "proto" ? value.toLowerCase() : value;
        }

        return entry;
    });
}
