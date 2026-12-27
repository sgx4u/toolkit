import { splitGraphemes } from "@sgx4u/string";
import {
    blockElements,
    hiddenElements,
} from "../constants/html-elements.constant.js";
import { escapeHtml } from "../escape-html/escape-html.js";
import { parseHtml } from "../parse-html/parse-html.js";
import type {
    HtmlNodeType,
    HtmlTextNodeType,
} from "../parse-html/parse-html.type.js";
import { stringifyHtml } from "../stringify-html/stringify-html.js";
import type { TruncateHtmlArgumentsType } from "./truncate-html.type.js";

/** The count of visible characters, and where a shortened text would end. */
type MeasureType = {
    length: number;
    /** Whether whitespace waits for the next visible character. */
    hasSpace: boolean;
    /** Whether the line has a visible character. */
    hasLineText: boolean;
    /** The most characters that stay before the ellipsis. */
    budget: number;
    cut: { node: HtmlTextNodeType; end: number } | undefined;
};

/**
 * Shortens the visible text of HTML and keeps its formatting.
 *
 * Only text a reader sees counts, by graphemes: tags, comments and the
 * content of `script`, `style`, `title`, `svg` and the like do not, a
 * reference such as `&amp;` is one character, and a run of whitespace is one,
 * or none at the start or end of a block. In a `pre` every character counts.
 * Images and line breaks count as nothing.
 *
 * When the text is longer than `maximumLength`, it is cut after a whole
 * grapheme, trailing whitespace outside a `pre` goes, the ellipsis follows,
 * every open element is closed and what comes after is left out. The cut may
 * fall inside a word. An ellipsis longer than `maximumLength` is itself cut and
 * is the whole result, so with `maximumLength` `0` a text that is cut gives
 * `""`. HTML that fits keeps all its content, such as an image with no text.
 * The result is written from the parsed tree, as {@link stringifyHtml} writes
 * it, so it is well formed even when the input is not, unless it holds a
 * `<plaintext>`, which nothing can end. This does not sanitize. Nothing throws.
 *
 * @example
 * truncateHtml({ html: "<p>Fish <b>and chips</b></p>", maximumLength: 9 }) // "<p>Fish <b>and…</b></p>"
 * truncateHtml({ html: "<b>a &amp; b", maximumLength: 5 }) // "<b>a &amp; b</b>"
 * @see {@link stripHtml} Returns the text without tags.
 * @see {@link sanitizeHtml} Removes what is not on an allowlist.
 */
export function truncateHtml({
    html,
    maximumLength,
    ellipsis = "\u2026",
}: TruncateHtmlArgumentsType): string {
    const limit = maximumLength > 0 ? Math.floor(maximumLength) : 0;
    const nodes = parseHtml(html);
    const ellipsisUnits = splitGraphemes(ellipsis);
    const measure: MeasureType = {
        length: 0,
        hasSpace: false,
        hasLineText: false,
        budget: limit - ellipsisUnits.length,
        cut: undefined,
    };
    measureNodes({ nodes, measure, limit, isPreformatted: false });
    if (measure.length <= limit) return stringifyHtml(nodes);
    if (measure.cut === undefined) {
        return escapeHtml(ellipsisUnits.slice(0, limit).join(""));
    }

    const { node, end } = measure.cut;
    node.text = node.text.slice(0, end) + ellipsis;
    removeAfter(nodes, node);

    return stringifyHtml(nodes);
}

/** Counts the visible text until it is longer than `limit`. */
function measureNodes({
    nodes,
    measure,
    limit,
    isPreformatted,
}: {
    nodes: readonly HtmlNodeType[];
    measure: MeasureType;
    limit: number;
    isPreformatted: boolean;
}): void {
    for (const node of nodes) {
        if (measure.length > limit) return;
        if (node.type === "text") {
            measureText({ node, measure, limit, isPreformatted });
        } else if (node.type === "element" && !hiddenElements.has(node.name)) {
            const isBlock =
                blockElements.has(node.name) ||
                node.name === "td" ||
                node.name === "th";
            if (isBlock) endLine(measure);
            measureNodes({
                nodes: node.children,
                measure,
                limit,
                isPreformatted: isPreformatted || node.name === "pre",
            });
            if (isBlock) endLine(measure);
        }
    }
}

/** Counts one text and notes the last place it can be cut. */
function measureText({
    node,
    measure,
    limit,
    isPreformatted,
}: {
    node: HtmlTextNodeType;
    measure: MeasureType;
    limit: number;
    isPreformatted: boolean;
}): void {
    let end = 0;
    for (const unit of splitGraphemes(node.text)) {
        if (measure.length > limit) return;
        end += unit.length;
        if (!isPreformatted && /^[\t\n\f\r ]+$/.test(unit)) {
            measure.hasSpace = measure.hasLineText;
            continue;
        }

        measure.length += measure.hasSpace ? 2 : 1;
        measure.hasSpace = false;
        measure.hasLineText = true;
        if (measure.length <= measure.budget) measure.cut = { node, end };
    }
}

/** Drops the whitespace at the end of a block and before the next one. */
function endLine(measure: MeasureType): void {
    measure.hasSpace = false;
    measure.hasLineText = false;
}

/** Removes every node after `last`, and says whether `last` is in `nodes`. */
function removeAfter(nodes: HtmlNodeType[], last: HtmlNodeType): boolean {
    const index = nodes.findIndex(
        (node) =>
            node === last ||
            (node.type === "element" && removeAfter(node.children, last)),
    );
    if (index === -1) return false;

    nodes.length = index + 1;

    return true;
}
