import { splitByMatches } from "@sgx4u/string";
import { escapeHtml } from "../escape-html/escape-html.js";
import { applyHtmlEdits } from "../utils/html-edits.util.js";
import type { HtmlEditType } from "../utils/html-edits.util.js";
import { readHtmlSegments } from "../utils/html-segments.util.js";
import type { HtmlSegmentType } from "../utils/html-segments.util.js";
import type { HighlightHtmlArgumentsType } from "./highlight-html.type.js";

/** A part of the HTML to put inside one element. */
type RangeType = { start: number; end: number };

/**
 * Wraps the matches of a search in the visible text of HTML with `<mark>`, and
 * leaves tags and attributes as they are.
 *
 * The query is matched against the text a reader sees: references are
 * decoded, a run of whitespace counts as one space outside `pre`, and a
 * non-breaking space matches a space. The matches follow `splitByMatches` of
 * `@sgx4u/string`: they never overlap, the longest query wins at one
 * place, and a match that starts or ends inside a grapheme is skipped. A match
 * may cross inline elements, and then each run of its text gets its own
 * element, so the result stays well formed. It does not cross a block, a
 * `<br>`, a table cell or a picture. Text in `script`, `style`, `title`,
 * `textarea`, `select`, `template`, `noscript`, `svg`, `math` and the like is
 * not searched.
 *
 * Only the elements are added: everything else stays as written, references
 * and line breaks too, so HTML with no match comes back unchanged. A match
 * that ends inside what one reference stands for takes the whole reference.
 * This does not sanitize. {@link sanitizeHtml} keeps `mark` but not `class`,
 * so call it first. Nothing throws and no input is mutated.
 *
 * @example
 * highlightHtml({ html: '<a href="/fox">Red fox</a>', query: "fox" }) // '<a href="/fox">Red <mark>fox</mark></a>'
 * highlightHtml({ html: "<p>fo<b>o</b></p>", query: "foo" }) // "<p><mark>fo</mark><b><mark>o</mark></b></p>"
 * highlightHtml({ html: "Fish &amp; chips", query: "& c", className: "hit" }) // 'Fish <mark class="hit">&amp; c</mark>hips'
 * highlightHtml({ html: "<p>a</p><p>b</p>", query: "ab" }) // "<p>a</p><p>b</p>"
 * @see {@link sanitizeHtml} Cleans HTML that is not yours.
 * @see {@link stripHtml} Returns the readable text.
 */
export function highlightHtml({
    html,
    query,
    ignoreCase = true,
    tag = "mark",
    className,
}: HighlightHtmlArgumentsType): string {
    const queries = typeof query === "string" ? [query] : query;
    const collapsed = queries.map((text) =>
        text.replaceAll(/[\t\n\f\r ]+/g, " ").replaceAll("\u00a0", " "),
    );
    const preformatted = queries.map((text) =>
        text.replaceAll(/\r\n?/g, "\n").replaceAll("\u00a0", " "),
    );
    const ranges: RangeType[] = [];
    for (const segment of readHtmlSegments(html)) {
        collectRanges(
            segment,
            segment.isPreformatted ? preformatted : collapsed,
            ignoreCase,
            ranges,
        );
    }

    const attribute =
        className === undefined ? "" : ` class="${escapeHtml(className)}"`;
    const edits: HtmlEditType[] = ranges.flatMap(({ start, end }) => [
        { start, end: start, text: `<${tag}${attribute}>` },
        { start: end, end, text: `</${tag}>` },
    ]);

    return applyHtmlEdits(html, edits);
}

/** Adds the ranges of the matches in one segment, one for each run of text. */
function collectRanges(
    { text, characters }: HtmlSegmentType,
    query: readonly string[],
    ignoreCase: boolean,
    ranges: RangeType[],
): void {
    let index = 0;
    for (const part of splitByMatches({ text, query, ignoreCase })) {
        const end = index + part.text.length;
        if (part.isMatch) {
            let run: number | undefined;
            for (const character of characters.slice(index, end)) {
                const last = ranges.at(-1);
                // Two matches inside one reference share its element.
                const isShared =
                    last !== undefined && character.start < last.end;
                if (isShared || character.run === run) {
                    last!.end = Math.max(last!.end, character.end);
                } else {
                    ranges.push({
                        start: character.start,
                        end: character.end,
                    });
                }

                run = character.run;
            }
        }

        index = end;
    }
}
