import { isEmail } from "../is-email/is-email.js";

/**
 * Reports whether text is a `mailto:` URL with an address-shaped path.
 *
 * One address, or each of several addresses separated by commas, must pass
 * `isEmail`. Percent-encoding in the path is decoded first. A query or fragment
 * may follow the addresses and is not inspected. A missing scheme, a malformed
 * percent escape, empty text and any other shape give `false`. Nothing throws
 * and no input is mutated.
 *
 * @example
 * isMailtoUri("mailto:ada@example.com") // true
 * isMailtoUri("mailto:a@b.co,c@d.org") // true
 * isMailtoUri("ada@example.com") // false
 * @see {@link isEmail} Checks one address.
 * @see {@link isUrl} Checks a complete URL.
 */
export function isMailtoUri(text: string): boolean {
    const path = /^mailto:([^?#]+)/i.exec(text)?.[1];
    if (path === undefined) return false;

    try {
        return decodeURIComponent(path).split(",").every(isEmail);
    } catch {
        return false;
    }
}
