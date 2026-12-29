import { formatHttpDate } from "@sgx4u/date-time";
import { isToken } from "../utils/header-text.util.js";
import { encodePercent } from "../utils/percent.util.js";
import type { FormatSetCookieHeaderArgumentsType } from "./format-set-cookie-header.type.js";

/** The longest name and value together that browsers keep. */
const maxPairBytes = 4096;

const sameSiteTexts = { strict: "Strict", lax: "Lax", none: "None" };

/**
 * Writes a `Set-Cookie` value.
 *
 * The value is percent-encoded, so any text is safe. Nothing is added that was
 * not asked for. It gives `undefined` for a cookie that would break the header
 * or that browsers refuse: a name that is not one word; a `domain` or `path`
 * with `;`, a line break or other characters they cannot hold; a `maxAge` that
 * is not a whole number; a bad date; `sameSite: "none"`, `isPartitioned` or a
 * `__Secure-` name without `isSecure`; and a `__Host-` name without
 * `isSecure` and `path: "/"`, or with a `domain`; and a name and encoded value
 * of more than 4096 bytes together. To delete a cookie, write it
 * with `maxAge: 0` and the same `path` and `domain`.
 *
 * @example
 * formatSetCookieHeader({ name: "id", value: "a b", path: "/", maxAge: 3600, isSecure: true, isHttpOnly: true, sameSite: "lax" })
 * // "id=a%20b; Max-Age=3600; Path=/; Secure; HttpOnly; SameSite=Lax"
 * formatSetCookieHeader({ name: "id; Domain=x", value: "1" }) // undefined
 * @see {@link parseSetCookieHeader} Reads one.
 */
export function formatSetCookieHeader(
    cookie: FormatSetCookieHeaderArgumentsType,
): string | undefined {
    if (!isAccepted(cookie)) return undefined;

    const { name, value, maxAge, expires, domain, path, sameSite } = cookie;
    const date = expires === undefined ? undefined : formatHttpDate(expires);
    if (expires !== undefined && date === undefined) return undefined;

    const encoded = encodePercent(value);
    // Both are ASCII, so a character is a byte.
    if (name.length + encoded.length > maxPairBytes) return undefined;

    return [
        `${name}=${encoded}`,
        maxAge === undefined ? "" : `Max-Age=${maxAge}`,
        date === undefined ? "" : `Expires=${date}`,
        domain === undefined ? "" : `Domain=${domain}`,
        path === undefined ? "" : `Path=${path}`,
        cookie.isSecure ? "Secure" : "",
        cookie.isHttpOnly ? "HttpOnly" : "",
        sameSite === undefined ? "" : `SameSite=${sameSiteTexts[sameSite]}`,
        cookie.isPartitioned ? "Partitioned" : "",
    ]
        .filter((part) => part !== "")
        .join("; ");
}

/** Whether the parts can be written and a browser would keep the cookie. */
function isAccepted({
    name,
    maxAge,
    domain,
    path,
    sameSite,
    isSecure = false,
    isPartitioned = false,
}: FormatSetCookieHeaderArgumentsType): boolean {
    if (!isToken(name)) return false;
    if (maxAge !== undefined && !Number.isSafeInteger(maxAge)) return false;
    if (
        domain !== undefined &&
        !/^\.?[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*$/.test(domain)
    ) {
        return false;
    }
    // Printable ASCII but `;`.
    if (path !== undefined && !/^\/[ -:<-~]*$/.test(path)) return false;

    const prefix = name.toLowerCase();
    if (
        prefix.startsWith("__host-") &&
        (path !== "/" || domain !== undefined)
    ) {
        return false;
    }

    const needsSecure =
        sameSite === "none" ||
        isPartitioned ||
        prefix.startsWith("__host-") ||
        prefix.startsWith("__secure-");

    return isSecure || !needsSecure;
}
