import {
    isToken,
    readParameters,
    splitUnquoted,
} from "../utils/header-text.util.js";
import type { AuthenticationChallengeType } from "./parse-www-authenticate-header.type.js";

/** A challenge being read: its parameters are still the parts of the header. */
type ChallengeDraftType = {
    scheme: string;
    token?: string;
    parts: string[];
};

/**
 * Reads the challenges of a `WWW-Authenticate` or `Proxy-Authenticate` value,
 * in order.
 *
 * Each challenge is a scheme with its parameters or its token. A comma
 * separates both challenges and parameters: a part that is `name=value` belongs
 * to the challenge before it, and any other part starts a challenge. Scheme and
 * parameter names are lowercased, quoted values are unquoted and the first of a
 * repeated parameter wins. A scheme may stand alone, such as `Negotiate`, or
 * carry one `token`. A value without quotes may hold any character but a space
 * or a quote, so an unquoted URL is read. A malformed part is skipped, and text
 * with no challenge gives `[]`. Several header lines joined with a comma, as
 * `Headers.get` returns them, are read as one list. Nothing throws.
 *
 * @returns The challenges, each with `parameters`, empty when it has none.
 * @example
 * parseWwwAuthenticateHeader('Bearer error="invalid_token", scope="read"')
 * // [{ scheme: "bearer", parameters: { error: "invalid_token", scope: "read" } }]
 * parseWwwAuthenticateHeader('Negotiate, Basic realm="a, b"')
 * // [{ scheme: "negotiate", parameters: {} }, { scheme: "basic", parameters: { realm: "a, b" } }]
 * @see {@link parseAuthorizationHeader} Reads the credentials a client sends back.
 */
export function parseWwwAuthenticateHeader(
    header: string,
): AuthenticationChallengeType[] {
    const drafts: ChallengeDraftType[] = [];
    for (const text of splitUnquoted(header, ",")) {
        const part = text.trim();
        if (isParameter(part)) {
            addParameter(drafts.at(-1), part);
            continue;
        }

        const space = part.search(/[ \t]/);
        const scheme = space === -1 ? part : part.slice(0, space);
        if (!isToken(scheme)) continue;

        const draft: ChallengeDraftType = {
            scheme: scheme.toLowerCase(),
            parts: [],
        };
        drafts.push(draft);
        const rest = space === -1 ? "" : part.slice(space).trim();
        // A token68 (RFC 9110) may end with `=`, unlike a parameter.
        if (/^[A-Za-z0-9._~+/-]+=*$/.test(rest)) draft.token = rest;
        else if (isParameter(rest)) addParameter(draft, rest);
    }

    return drafts.map(({ parts, ...challenge }) => ({
        ...challenge,
        parameters: readParameters(parts),
    }));
}

/** Whether `part` is a name, a `=` and whatever follows. */
function isParameter(part: string): boolean {
    const equals = part.indexOf("=");

    return equals !== -1 && isToken(part.slice(0, equals).trim());
}

/**
 * Keeps `part` for its challenge when the value is one quoted string or one
 * word, so a missing comma or quote does not give a wrong value. A challenge
 * with a token takes no parameter.
 */
function addParameter(
    draft: ChallengeDraftType | undefined,
    part: string,
): void {
    const value = part.slice(part.indexOf("=") + 1).trim();
    if (draft === undefined || draft.token !== undefined) return;
    // Without its escapes, a quoted string is two quotes around no quote. One
    // pattern for both steps overflows the stack on millions of escapes.
    const bare = value.replace(/\\[\s\S]/g, "_");
    if (/^(?:"[^"\\]*"|[^\s"]+)$/.test(bare)) draft.parts.push(part);
}
