import { unescapeHtmlEntities } from "@sgx4u/html";

/** The last search for each closing marker, so forward scans stay linear. */
export type SearchesType = Map<string, { from: number; at: number }>;

/** What ends each kind of HTML that is no tag. */
const htmlMarkers: readonly (readonly [RegExp, string, number])[] = [
    [/<!--/y, "-->", 2],
    [/<\?/y, "?>", 2],
    [/<!\[CDATA\[/y, "]]>", 9],
    [/<![a-z]/iy, ">", 3],
];

/** An opening or closing HTML tag, as CommonMark defines them. */
export const tagExpression: RegExp =
    /<(?:[a-z][a-z\d-]*(?:[ \t\n]+[a-z_:][\w:.-]*(?:[ \t\n]*=[ \t\n]*(?:[^ \t\n"'=<>`]+|'[^']*'|"[^"]*"))?)*[ \t\n]*\/?|\/[a-z][a-z\d-]*[ \t\n]*)>/iy;

/** An address with a scheme, or an email address, between `<` and `>`. */
const autolinkExpression =
    /<(?:([a-z][a-z\d+.-]{1,31}:[^\0- <>\x7f]*)|([\w.!#$%&'*+/=?^`{|}~-]+@[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?(?:\.[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?)*))>/iy;

/** A backslash escape, or the shape of a character reference. */
const escapeExpression =
    /\\([!-/:-@[-`{-~])|&(?:[a-z][a-z\d]{0,30}|#\d{1,7}|#x[\da-f]{1,6});/gi;

const referenceExpression =
    /&(?:[a-z][a-z\d]{0,30}|#\d{1,7}|#x[\da-f]{1,6});/iy;

/**
 * A CommonMark autolink at `start`: its address, the text it shows and the
 * index after it, or `undefined`.
 *
 * @example
 * readAutolink("<a@b.co>", 0) // { url: "mailto:a@b.co", text: "a@b.co", next: 8 }
 */
export function readAutolink(
    text: string,
    start: number,
): { url: string; text: string; next: number } | undefined {
    autolinkExpression.lastIndex = start;
    const match = autolinkExpression.exec(text);
    if (match === null) return undefined;
    const [written, address, email] = match;

    return {
        url: address ?? `mailto:${email!}`,
        text: address ?? email!,
        next: start + written.length,
    };
}

/**
 * Index after the HTML tag, comment, instruction or declaration that starts at
 * `start`, or `undefined`. `searches` is shared by the reads in one text.
 *
 * @example
 * readHtmlInline("<b>", 0, new Map()) // 3
 */
export function readHtmlInline(
    text: string,
    start: number,
    searches: SearchesType,
): number | undefined {
    for (const [opening, closing, skipped] of htmlMarkers) {
        opening.lastIndex = start;
        if (!opening.test(text)) continue;
        const end = findNext(text, closing, start + skipped, searches);

        return end === -1 ? undefined : end + closing.length;
    }

    tagExpression.lastIndex = start;

    return tagExpression.test(text) ? tagExpression.lastIndex : undefined;
}

/** `text.indexOf(needle, from)`, reusing the last search where it can. */
function findNext(
    text: string,
    needle: string,
    from: number,
    searches: SearchesType,
): number {
    const last = searches.get(needle);
    if (
        last !== undefined &&
        from >= last.from &&
        (last.at === -1 || last.at >= from)
    ) {
        return last.at;
    }

    const at = text.indexOf(needle, from);
    searches.set(needle, { from, at });

    return at;
}

/**
 * Where the last run of backticks of each length starts.
 *
 * @example
 * findLastCodeFences("`a`").get(1) // 2
 */
export function findLastCodeFences(text: string): Map<number, number> {
    const last = new Map<number, number>();
    for (const { 0: fence, index } of text.matchAll(/`+/g)) {
        last.set(fence.length, index);
    }

    return last;
}

/**
 * Reads the code span at `index`. Without a closing run, `content` is
 * `undefined` and `end` is the index after the backticks.
 *
 * @example
 * readCodeSpan("`a`", 0, findLastCodeFences("`a`")) // { content: "a", end: 3 }
 */
export function readCodeSpan(
    text: string,
    index: number,
    lastCodeFences: ReadonlyMap<number, number>,
): { content: string | undefined; end: number } {
    let start = index;
    while (text.charAt(start) === "`") start += 1;
    const length = start - index;
    let close =
        (lastCodeFences.get(length) ?? 0) > index
            ? text.indexOf("`", start)
            : -1;
    while (close !== -1) {
        let end = close;
        while (text.charAt(end) === "`") end += 1;
        if (end - close === length) {
            const code = text.slice(start, close).replaceAll("\n", " ");
            const isPadded =
                code.startsWith(" ") &&
                code.endsWith(" ") &&
                code.trim() !== "";

            return { content: isPadded ? code.slice(1, -1) : code, end };
        }

        close = text.indexOf("`", end);
    }

    return { content: undefined, end: start };
}

/**
 * The reference label between `[` and `]`: at most 999 characters and no
 * unescaped bracket, as CommonMark requires, so each attempt stays short.
 *
 * @example
 * readLabel("[a]", 0) // { text: "a", next: 3 }
 */
export function readLabel(
    text: string,
    open: number,
): { text: string; next: number } | undefined {
    if (text.charAt(open) !== "[") return undefined;
    let index = open + 1;
    while (index < text.length && index - open <= 1000) {
        const character = text.charAt(index);
        if (character === "[") return undefined;
        if (character === "]") {
            return { text: text.slice(open + 1, index), next: index + 1 };
        }

        index += character === "\\" ? 2 : 1;
    }

    return undefined;
}

/**
 * Decodes backslash escapes and character references.
 *
 * @example
 * decodeMarkdown("a\\_b &amp; c") // "a_b & c"
 */
export function decodeMarkdown(text: string): string {
    return text.replace(
        escapeExpression,
        (written, escaped: string | undefined) =>
            escaped ?? decodeReference(written) ?? written,
    );
}

/**
 * One character reference that ends with `;`, or `undefined`.
 *
 * @example
 * readEntity("&amp;", 0) // { value: "&", next: 5 }
 */
export function readEntity(
    text: string,
    start: number,
): { value: string; next: number } | undefined {
    referenceExpression.lastIndex = start;
    const written = referenceExpression.exec(text)?.[0];
    const value = written && decodeReference(written);
    if (value === undefined) return undefined;

    return { value, next: start + written!.length };
}

/** The text of a character reference, or `undefined` when it names none. */
function decodeReference(reference: string): string | undefined {
    const decoded = unescapeHtmlEntities(reference);
    // HTML decodes a known prefix such as `&not` in `&notit;`; CommonMark
    // needs the whole name, and only `&semi;` decodes to text ending in `;`.
    const isPartial = decoded.length > 1 && decoded.endsWith(";");

    return decoded === reference || isPartial ? undefined : decoded;
}
