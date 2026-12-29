import { isEmail } from "../is-email/is-email.js";
import { toAsciiLowerCase } from "./ascii-case.util.js";

/** The most characters of a domain name (RFC 1035), so no listed one is longer. */
const longestDomain = 253;

/**
 * The lowercase domain of an address `isEmail` accepts, or `undefined`.
 *
 * @example
 * readEmailDomain("User@Example.COM") // "example.com"
 */
export function readEmailDomain(text: string): string | undefined {
    if (!isEmail(text)) return undefined;

    const at = text.lastIndexOf("@");

    return toAsciiLowerCase(text.slice(at + 1));
}

/**
 * Whether `domain` or one of its parents is in `listed`.
 *
 * @example
 * matchesListedDomain("foo.example.com", new Set(["example.com"])) // true
 */
export function matchesListedDomain(
    domain: string,
    listed: Set<string>,
): boolean {
    let current = domain;
    if (current.length > longestDomain) {
        // Slicing each parent of a very long domain takes quadratic time.
        const dot = current.indexOf(".", current.length - longestDomain - 1);
        if (dot === -1) return false;

        current = current.slice(dot + 1);
    }

    while (true) {
        if (listed.has(current)) return true;

        const dot = current.indexOf(".");
        if (dot === -1) return false;

        current = current.slice(dot + 1);
    }
}
