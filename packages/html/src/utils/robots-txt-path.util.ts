/**
 * A percent escape, or a character that is written as one: anything outside
 * the reserved and unreserved sets of RFC 3986, and `'`.
 */
const encodablePattern =
    /%([0-9A-Fa-f]{2})|[^A-Za-z0-9\-._~:/?#[\]@!$&()*+,;=%]/gu;

const unreservedPattern = /[A-Za-z0-9\-._~]/;

const textEncoder = /* @__PURE__ */ new TextEncoder();

/**
 * Gives a path the one spelling it is compared in: escapes of unreserved
 * characters are decoded, other escapes are upper case, and every character
 * that needs an escape has one. A `%` that starts no escape stays.
 */
export function normalizeRobotsTxtPath(path: string): string {
    return path.replaceAll(
        encodablePattern,
        (match, hexadecimal: string | undefined) => {
            if (hexadecimal === undefined) return encodeCharacter(match);
            const decoded = String.fromCharCode(
                Number.parseInt(hexadecimal, 16),
            );

            return unreservedPattern.test(decoded)
                ? decoded
                : match.toUpperCase();
        },
    );
}

/**
 * Normalises the path of a rule. `*` stays a wildcard and a final `$` the end
 * anchor; any other `$` becomes `%24`.
 */
export function normalizeRobotsTxtRulePath(path: string): string {
    const isAnchored = path.endsWith("$");
    const body = isAnchored ? path.slice(0, -1) : path;
    const normalized = normalizeRobotsTxtPath(body).replaceAll("$", "%24");

    return isAnchored ? `${normalized}$` : normalized;
}

/** The UTF-8 bytes of a character as percent escapes. */
function encodeCharacter(character: string): string {
    let output = "";
    for (const byte of textEncoder.encode(character)) {
        output += `%${byte.toString(16).toUpperCase().padStart(2, "0")}`;
    }

    return output;
}
