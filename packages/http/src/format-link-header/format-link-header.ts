import {
    encodeExtendedText,
    isToken,
    quoteText,
} from "../utils/header-text.util.js";
import type { FormatLinkEntryType } from "./format-link-header.type.js";

/**
 * Writes a `Link` header from a list of links.
 *
 * It gives `undefined` when a link cannot be written safely: a `url` with a
 * space, `<`, `>`, a line break or a character outside ASCII (encode it first,
 * with `new URL(url).href`), a parameter name that is not one word, or a
 * value that is not printable ASCII under a name without `*`. An empty list
 * gives `""`. Nothing throws and nothing is mutated.
 *
 * @example
 * formatLinkHeader([{ url: "https://example.com/2", rel: "next" }, { url: "https://example.com/9", rel: ["last"] }])
 * // '<https://example.com/2>; rel="next", <https://example.com/9>; rel="last"'
 * formatLinkHeader([{ url: "https://example.com/a>; rel=next" }]) // undefined
 * @see {@link parseLinkHeader} Reads one.
 */
export function formatLinkHeader(
    links: readonly FormatLinkEntryType[],
): string | undefined {
    const values: string[] = [];
    for (const link of links) {
        const value = formatLink(link);
        if (value === undefined) return undefined;
        values.push(value);
    }

    return values.join(", ");
}

/** Writes one link, or `undefined` when a part cannot be written. */
function formatLink({
    url,
    rel = [],
    parameters = {},
}: FormatLinkEntryType): string | undefined {
    // Visible ASCII but `<` and `>`.
    if (!/^[!-;=?-~]*$/.test(url)) return undefined;

    const relation = typeof rel === "string" ? rel : rel.join(" ");
    const parts = [`<${url}>`];
    const entries = Object.entries(parameters).filter(
        ([name]) => name !== "rel",
    );
    if (relation !== "") entries.unshift(["rel", relation]);
    for (const [name, text] of entries) {
        if (!isToken(name)) return undefined;
        if (name.endsWith("*")) {
            parts.push(`${name}=${encodeExtendedText(text)}`);
        } else if (/^[ -~]*$/.test(text)) {
            parts.push(`${name}=${quoteText(text)}`);
        } else {
            return undefined;
        }
    }

    return parts.join("; ");
}
