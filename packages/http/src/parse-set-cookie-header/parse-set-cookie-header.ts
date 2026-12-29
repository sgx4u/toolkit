import { readCookiePair } from "../utils/cookie.util.js";
import type { SetCookieEntryType } from "./parse-set-cookie-header.type.js";

const months =
    /* @__PURE__ */ "jan feb mar apr may jun jul aug sep oct nov dec".split(
        " ",
    );

/**
 * Reads one `Set-Cookie` value: the name, the value and the attributes.
 *
 * Attribute names ignore case, and the last of a repeated one wins, as in a
 * browser. `Expires` is read as a browser reads it (RFC 6265, section 5.1.1),
 * which takes older forms such as `01-Jan-70` and ignores the weekday; a date
 * it cannot read, a bad `Max-Age`, a bad `SameSite` or a path without `/` is
 * left out. `%XX` in the value is decoded. A value with no name or no
 * `=` gives `undefined`. Read several cookies from
 * `response.headers.getSetCookie()`, one call each. Nothing throws.
 * Unlike `set-cookie-parser`, a value with no name gives `undefined`.
 *
 * @example
 * parseSetCookieHeader("id=a1; Path=/; Max-Age=60; Secure; HttpOnly; SameSite=Lax")
 * // { name: "id", value: "a1", isSecure: true, isHttpOnly: true, isPartitioned: false, path: "/", maxAge: 60, sameSite: "lax" }
 * parseSetCookieHeader("no pair") // undefined
 * @see {@link formatSetCookieHeader} Writes one.
 * @see {@link parseCookieHeader} Reads a request `Cookie` header.
 */
export function parseSetCookieHeader(
    value: string,
): SetCookieEntryType | undefined {
    const [pair = "", ...attributes] = value.split(";");
    const cookie = readCookiePair(pair);
    if (cookie === undefined) return undefined;

    const entry: SetCookieEntryType = {
        ...cookie,
        isSecure: false,
        isHttpOnly: false,
        isPartitioned: false,
    };
    for (const attribute of attributes) {
        const equals = attribute.indexOf("=");
        const name = equals === -1 ? attribute : attribute.slice(0, equals);
        const text = equals === -1 ? "" : attribute.slice(equals + 1).trim();
        applyAttribute(entry, name.trim().toLowerCase(), text);
    }

    return entry;
}

/** Puts one attribute on the cookie, when it can be read. */
function applyAttribute(
    entry: SetCookieEntryType,
    name: string,
    text: string,
): void {
    if (name === "secure") entry.isSecure = true;
    else if (name === "httponly") entry.isHttpOnly = true;
    else if (name === "partitioned") entry.isPartitioned = true;
    else if (name === "max-age" && /^-?\d+$/.test(text)) {
        entry.maxAge = Number(text);
    } else if (name === "expires") {
        const expires = readCookieDate(text);
        if (expires !== undefined) entry.expires = expires;
    } else if (name === "domain") {
        const domain = text.replace(/^\./, "").toLowerCase();
        if (domain !== "") entry.domain = domain;
    } else if (name === "path" && text.startsWith("/")) {
        entry.path = text;
    } else if (name === "samesite") {
        const sameSite = text.toLowerCase();
        if (
            sameSite === "strict" ||
            sameSite === "lax" ||
            sameSite === "none"
        ) {
            entry.sameSite = sameSite;
        }
    }
}

/**
 * Reads a cookie date (RFC 6265, section 5.1.1): the first time, day of the
 * month, month and year among the words, in any order. Every date is UTC.
 */
function readCookieDate(text: string): Date | undefined {
    let time: RegExpExecArray | null = null;
    let day: number | undefined;
    let month: number | undefined;
    let year: number | undefined;
    for (const word of text.split(/[\t -/;-@[-`{-~]+/)) {
        const digits = /^\d+/.exec(word)?.[0] ?? "";
        const clock = /^(\d{1,2}):(\d{1,2}):(\d{1,2})(?!\d)/.exec(word);
        const name = months.indexOf(word.slice(0, 3).toLowerCase());
        if (time === null && clock !== null) time = clock;
        else if (day === undefined && /^\d{1,2}$/.test(digits)) {
            day = Number(digits);
        } else if (month === undefined && name !== -1) month = name;
        else if (year === undefined && /^\d{2,4}$/.test(digits)) {
            year = Number(digits);
        }
    }

    if (time === null || day === undefined) return undefined;
    if (month === undefined || year === undefined) return undefined;

    if (year < 70) year += 2000;
    else if (year < 100) year += 1900;

    const [, hour, minute, second] = time.map(Number) as number[];
    if (year < 1601 || hour! > 23 || minute! > 59 || second! > 59) {
        return undefined;
    }

    const date = new Date(Date.UTC(year, month, day, hour, minute, second));

    // A day the month does not have carries into another month and changes.
    return date.getUTCDate() === day ? date : undefined;
}
