import { decodeExtendedText, unquote } from "../utils/header-text.util.js";
import type { LinkHeaderEntryType } from "./parse-link-header.type.js";

/** The `<` `>` around a URI. */
const uriPattern = /<([^<>]*)>/y;
/** A parameter name, and the `=` when a value follows. */
const namePattern = /([!#$%&'*+.^_`|~0-9A-Za-z-]+)[ \t]*(?:(=)[ \t]*)?/y;

/**
 * Reads an HTTP `Link` header (RFC 8288) as a list of links, in order.
 *
 * Each link is `{ url, rel, parameters }`. Parameter names are lowercased.
 * `rel` is a space-separated list, lowercased. The first of a repeated
 * parameter is kept. Quoted and unquoted values are both read, and a comma
 * inside quotes or inside `<` `>` does not split links. `title*` is decoded
 * per RFC 8187; a bad encoding keeps the raw value. An empty parameter, as
 * a trailing or doubled `;` leaves, is passed over. A malformed link is
 * skipped and the rest of the header is still read. Unlike
 * `parse-link-header`, a link without `rel` is kept, and the result is a
 * list rather than a map keyed by relation. Empty text returns `[]`.
 * Nothing throws and no input is mutated.
 *
 * @example
 * parseLinkHeader('<https://example.com/2>; rel="next"')
 * // [{ url: "https://example.com/2", rel: ["next"], parameters: {} }]
 * parseLinkHeader('<https://example.com/2>; rel="next"').find((link) => link.rel.includes("next"))?.url
 * // "https://example.com/2"
 * parseLinkHeader("none") // []
 * @see {@link formatLinkHeader} Writes one.
 */
export function parseLinkHeader(header: string): LinkHeaderEntryType[] {
    const links: LinkHeaderEntryType[] = [];
    const lastClosingQuote = findLastClosingQuote(header);
    let index = 0;
    while (index < header.length) {
        index = skipLinkSpace(header, index);
        if (index >= header.length) break;
        if (header.charAt(index) === ",") {
            index += 1;
            continue;
        }

        const parsed = readLink(header, index, lastClosingQuote);
        if (parsed === undefined) {
            index = skipMalformedLink(header, index, lastClosingQuote);
            continue;
        }

        links.push(parsed.link);
        index = parsed.next;
    }

    return links;
}

/** Index of the last `"` that no `\` escapes, or `-1`. */
function findLastClosingQuote(header: string): number {
    let last = -1;
    for (const { 0: text, index } of header.matchAll(/\\[\s\S]|"/g)) {
        if (text === '"') last = index;
    }

    return last;
}

/** Index of the next character that is not a space or a tab. */
function skipLinkSpace(header: string, start: number): number {
    return start + matchAt(/[ \t]*/y, header, start)![0].length;
}

/** What a sticky pattern matches at `index`, or `null`. */
function matchAt(
    pattern: RegExp,
    header: string,
    index: number,
): RegExpExecArray | null {
    pattern.lastIndex = index;

    return pattern.exec(header);
}

/** One parsed link and the index after it. */
function readLink(
    header: string,
    start: number,
    lastClosingQuote: number,
): { link: LinkHeaderEntryType; next: number } | undefined {
    const uri = matchAt(uriPattern, header, start);
    if (uri === null) return undefined;

    let rel: string[] = [];
    // A map, so that a name such as `constructor` is an ordinary parameter.
    const parameters = new Map<string, string>();
    let index = skipLinkSpace(header, start + uri[0].length);
    while (header.charAt(index) === ";") {
        index = skipLinkSpace(header, index + 1);
        if (["", ";", ","].includes(header.charAt(index))) continue;
        const parameter = readParameter(header, index, lastClosingQuote);
        if (parameter === undefined) return undefined;
        const { name, value } = parameter;
        index = skipLinkSpace(header, parameter.next);
        if (name === "rel") {
            if (rel.length === 0) rel = splitRel(value);
        } else if (!parameters.has(name)) {
            // A name with `*` is encoded; a bad encoding keeps the text.
            const decoded = name.endsWith("*")
                ? decodeExtendedText(value)
                : undefined;
            parameters.set(name, decoded ?? value);
        }
    }

    if (!["", ","].includes(header.charAt(index))) return undefined;

    return {
        link: { url: uri[1]!, rel, parameters: Object.fromEntries(parameters) },
        next: index + 1,
    };
}

/** One parameter name and value, and the index after them. */
function readParameter(
    header: string,
    start: number,
    lastClosingQuote: number,
): { name: string; value: string; next: number } | undefined {
    const match = matchAt(namePattern, header, start);
    if (match === null) return undefined;
    const name = match[1]!.toLowerCase();
    const index = start + match[0].length;
    if (match[2] === undefined) return { name, value: "", next: index };

    if (header.charAt(index) === '"') {
        const quoted = readQuoted(header, index, lastClosingQuote);

        return quoted && { name, ...quoted };
    }

    const value = matchAt(/[^;, \t]*/y, header, index)![0];

    return { name, value, next: index + value.length };
}

/** The text of a quoted value with no `\` escapes, and the index after it. */
function readQuoted(
    header: string,
    start: number,
    lastClosingQuote: number,
): { value: string; next: number } | undefined {
    // Without this, each unclosed quote would be read to the end again.
    if (start >= lastClosingQuote) return undefined;
    // A pattern for this overflows the stack on millions of escapes.
    let end = start + 1;
    while (header.charAt(end) !== '"') {
        end += header.charAt(end) === "\\" ? 2 : 1;
    }

    return { value: unquote(header.slice(start, end + 1)), next: end + 1 };
}

/** The lowercased relations of a `rel` value. */
function splitRel(value: string): string[] {
    return value
        .toLowerCase()
        .split(/[ \t]+/)
        .filter((relation) => relation !== "");
}

/**
 * Index after a malformed link, at the next comma outside a closed quote
 * and a closed `<` `>`. An unclosed quote or `<` is read as plain text, so
 * the links after it are still read.
 */
function skipMalformedLink(
    header: string,
    start: number,
    lastClosingQuote: number,
): number {
    let index = start;
    while (index < header.length) {
        const character = header.charAt(index);
        if (character === ",") return index + 1;
        if (character === "<") {
            index += matchAt(uriPattern, header, index)?.[0].length ?? 1;
        } else {
            const quoted =
                character === '"'
                    ? readQuoted(header, index, lastClosingQuote)
                    : undefined;
            index = quoted?.next ?? index + 1;
        }
    }

    return index;
}
