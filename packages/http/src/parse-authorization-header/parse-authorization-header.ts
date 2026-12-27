import { decodeBase64 } from "@sgx4u/string";
import {
    isToken,
    readParameters,
    splitUnquoted,
} from "../utils/header-text.util.js";
import type { AuthorizationEntryType } from "./parse-authorization-header.type.js";

/**
 * Reads an `Authorization` value: the scheme and the credentials.
 *
 * One credential with no spaces is `token`; `name=value` pairs, as `Digest`
 * sends, are `parameters`. `Basic` is also decoded as UTF-8 into `username`,
 * up to the first `:`, and `password`. It gives `undefined` for no scheme, for
 * `Basic` or `Bearer` without a token, for `Basic` that cannot be decoded or
 * has no `:`, and for text that is neither form. It checks no credential.
 * Nothing throws.
 * Unlike `basic-auth`, every scheme is read, not only `Basic`.
 *
 * @example
 * parseAuthorizationHeader("Bearer abc.def") // { scheme: "bearer", parameters: {}, token: "abc.def" }
 * parseAuthorizationHeader("Basic YWRhOnNlY3JldA==")?.password // "secret"
 * parseAuthorizationHeader("Basic !!!") // undefined
 * @see {@link parseWwwAuthenticateHeader} Reads the challenges a server sends.
 */
export function parseAuthorizationHeader(
    value: string,
): AuthorizationEntryType | undefined {
    const text = value.trim();
    const space = text.indexOf(" ");
    const scheme = (space === -1 ? text : text.slice(0, space)).toLowerCase();
    const rest = space === -1 ? "" : text.slice(space).trim();
    if (!isToken(scheme)) return undefined;

    // A token68 (RFC 9110) may end with `=`, unlike a parameter. `|` is not
    // part of it, but some frameworks issue such tokens.
    const isSingle = /^[A-Za-z0-9._~+/|-]+=*$/.test(rest);
    const needsToken = scheme === "basic" || scheme === "bearer";
    if (needsToken && !isSingle) return undefined;

    const entry = { scheme, parameters: {} };
    if (scheme === "basic") return readBasic(rest);
    if (isSingle) return { ...entry, token: rest };

    const parameters = readParameters(splitUnquoted(rest, ","));
    if (rest !== "" && Object.keys(parameters).length === 0) return undefined;

    return { scheme, parameters };
}

/** Decodes the credentials of `Basic`. */
function readBasic(token: string): AuthorizationEntryType | undefined {
    const decoded = decodeBase64(token);
    const colon = decoded?.indexOf(":") ?? -1;
    if (decoded === undefined || colon === -1) return undefined;

    return {
        scheme: "basic",
        parameters: {},
        token,
        username: decoded.slice(0, colon),
        password: decoded.slice(colon + 1),
    };
}
