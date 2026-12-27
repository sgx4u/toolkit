const nameStart =
    ":A-Z_a-z\\u{C0}-\\u{D6}\\u{D8}-\\u{F6}\\u{F8}-\\u{2FF}\\u{370}-\\u{37D}\\u{37F}-\\u{1FFF}\\u{200C}-\\u{200D}\\u{2070}-\\u{218F}\\u{2C00}-\\u{2FEF}\\u{3001}-\\u{D7FF}\\u{F900}-\\u{FDCF}\\u{FDF0}-\\u{FFFD}\\u{10000}-\\u{EFFFF}";
const nameRest = "\\u{300}-\\u{36F}\\-.0-9\\u{B7}\\u{203F}-\\u{2040}";

/** A name of XML 1.0, read at `lastIndex`. */
const namePattern = /* @__PURE__ */ new RegExp(
    `[${nameStart}][${nameRest}${nameStart}]*`,
    "uy",
);

/** A character that no XML 1.0 document can hold. */
const disallowedCharacterPattern =
    /[^\t\n\r\u{20}-\u{D7FF}\u{E000}-\u{FFFD}\u{10000}-\u{10FFFF}]/u;

/** The XML name that starts at `index`, or `undefined` when none does. */
export function readXmlName(text: string, index: number): string | undefined {
    namePattern.lastIndex = index;

    return namePattern.exec(text)?.[0];
}

/**
 * The index of the first character of `text` that XML 1.0 cannot hold, or -1.
 * A half of a surrogate pair counts only when the other half is missing.
 */
export function searchDisallowedXmlCharacter(text: string): number {
    return text.search(disallowedCharacterPattern);
}

/** Names a character by its code, such as `U+0000`. */
export function describeCodeUnit(text: string, index: number): string {
    const code = text.charCodeAt(index).toString(16).toUpperCase();

    return `U+${code.padStart(4, "0")}`;
}

/**
 * Whether spaces are kept inside an element with these attributes, by its
 * `xml:space` or else by what its parent says.
 */
export function isSpacePreserved(
    attributes: Readonly<Record<string, string>>,
    isParentPreserving: boolean,
): boolean {
    const space = Object.hasOwn(attributes, "xml:space")
        ? attributes["xml:space"]
        : undefined;
    if (space === "preserve") return true;

    return space === "default" ? false : isParentPreserving;
}
