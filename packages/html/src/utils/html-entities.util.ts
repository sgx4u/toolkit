import {
    html4EntityNames,
    html5NamedCharacters,
    html5OptionalSemicolon,
} from "../data/html-named-characters.data.js";
import type { HtmlEntityLevelType } from "../types/html-entity-level.type.js";

/** The names XML itself knows. */
export const xmlEntityNames: ReadonlySet<string> = /* @__PURE__ */ new Set([
    "amp",
    "apos",
    "gt",
    "lt",
    "quot",
]);

/** The length of the longest name that may omit its semicolon. */
const longestOptionalNameLength = 6;

/** What numbers 0x80 to 0x9F stand for: the bytes of windows-1252. */
const windows1252Characters =
    "€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008DŽ\u008F\u0090‘’“”•–—˜™š›œ\u009DžŸ";

let html4Names: Set<string> | undefined;
let optionalNames: Set<string> | undefined;

/** One decoded reference and the index just after it. */
type DecodedReferenceType = { replacement: string; nextIndex: number };

/**
 * Decodes character references in `text` at `level`. In an attribute value, a
 * name without a semicolon stays as written before a letter, a digit or `=`,
 * as in a browser.
 *
 * @example
 * unescapeHtmlEntityText({ text: "&amp;", level: "html5" }) // "&"
 * unescapeHtmlEntityText({ text: "&region", level: "html5", isAttribute: true }) // "&region"
 */
export function unescapeHtmlEntityText({
    text,
    level,
    isAttribute = false,
}: {
    text: string;
    level: HtmlEntityLevelType;
    isAttribute?: boolean;
}): string {
    let decoded = "";
    let copied = 0;
    let start = text.indexOf("&");
    while (start !== -1) {
        const reference = readHtmlReference({
            text,
            start,
            level,
            isAttribute,
        });
        if (reference !== undefined) {
            decoded += text.slice(copied, start) + reference.replacement;
            copied = reference.nextIndex;
        }

        start = text.indexOf("&", reference?.nextIndex ?? start + 1);
    }

    return decoded + text.slice(copied);
}

/**
 * Reads the character reference that starts at the `&` at `start`, or gives
 * `undefined` when none does.
 *
 * @example
 * readHtmlReference({ text: "&lt;", start: 0, level: "html5", isAttribute: false }) // { replacement: "<", nextIndex: 4 }
 */
export function readHtmlReference({
    text,
    start,
    level,
    isAttribute,
}: {
    text: string;
    start: number;
    level: HtmlEntityLevelType;
    isAttribute: boolean;
}): DecodedReferenceType | undefined {
    const pattern = /&(?:#(?:x([\da-f]+)|(\d+));?|([a-z][a-z\d]*)(;?))/iy;
    pattern.lastIndex = start;
    const match = pattern.exec(text);
    if (match === null) return undefined;

    const [, hexadecimal, decimal, name, semicolon] = match;
    const nextIndex = pattern.lastIndex;
    if (name === undefined) {
        const codePoint =
            hexadecimal === undefined
                ? Number(decimal)
                : Number.parseInt(hexadecimal, 16);

        return { replacement: readCodePoint(codePoint), nextIndex };
    }

    const replacement = semicolon ? findCharacters(name, level) : undefined;
    if (replacement !== undefined) return { replacement, nextIndex };

    const optional = findOptionalName(name, level);
    if (optional === undefined) return undefined;
    const optionalEnd = start + 1 + optional.name.length;
    if (isAttribute && /[a-z\d=]/i.test(text.charAt(optionalEnd))) {
        return undefined;
    }

    return { replacement: optional.replacement, nextIndex: optionalEnd };
}

/** The character a numeric reference to `codePoint` stands for. */
function readCodePoint(codePoint: number): string {
    const isSurrogate = codePoint >= 0xd800 && codePoint <= 0xdfff;
    if (codePoint === 0 || codePoint > 0x10ffff || isSurrogate) {
        return "\uFFFD";
    }
    if (codePoint >= 0x80 && codePoint <= 0x9f) {
        return windows1252Characters.charAt(codePoint - 0x80);
    }

    return String.fromCodePoint(codePoint);
}

/** What `name` stands for, or `undefined` when `level` does not know it. */
function findCharacters(
    name: string,
    level: HtmlEntityLevelType,
): string | undefined {
    if (level === "xml" && !xmlEntityNames.has(name)) return undefined;
    if (level === "html4") {
        html4Names ??= new Set(html4EntityNames);
        if (!html4Names.has(name)) return undefined;
    }

    return Object.hasOwn(html5NamedCharacters, name)
        ? html5NamedCharacters[name]
        : undefined;
}

/** The longest name at the start of `text` that may omit its semicolon. */
function findOptionalName(
    text: string,
    level: HtmlEntityLevelType,
): { name: string; replacement: string } | undefined {
    optionalNames ??= new Set(html5OptionalSemicolon);
    const longest = Math.min(text.length, longestOptionalNameLength);
    for (let length = longest; length > 0; length -= 1) {
        const name = text.slice(0, length);
        if (!optionalNames.has(name)) continue;
        const replacement = findCharacters(name, level);
        if (replacement !== undefined) return { name, replacement };
    }

    return undefined;
}
