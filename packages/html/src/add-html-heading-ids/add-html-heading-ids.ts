import { extendWordSet } from "../utils/word-set.util.js";
import { slugify } from "@sgx4u/string";
import { hiddenElements } from "../constants/html-elements.constant.js";
import { escapeHtml } from "../escape-html/escape-html.js";
import { readHtmlSource } from "../parse-html/parse-html.js";
import type { HtmlStartTagType } from "../parse-html/parse-html.js";
import type {
    HtmlElementNodeType,
    HtmlNodeType,
} from "../parse-html/parse-html.type.js";
import { collapseSpaces } from "../utils/collapse-spaces.util.js";
import { applyHtmlEdits } from "../utils/html-edits.util.js";
import type { HtmlEditType } from "../utils/html-edits.util.js";
import { readHtmlText } from "../utils/html-text.util.js";
import type {
    AddHtmlHeadingIdsResultType,
    HtmlHeadingType,
} from "./add-html-heading-ids.type.js";

/**
 * A browser ends a heading where the next one starts, so a heading inside
 * another, left by a missing end tag, is not part of its text.
 */
const skippedInHeadings: ReadonlySet<string> = /* @__PURE__ */ extendWordSet(
    hiddenElements,
    "h1 h2 h3 h4 h5 h6",
);

/**
 * Gives every `h1` to `h6` of HTML an `id` and lists the headings, as a table
 * of contents needs them.
 *
 * A heading that has an `id` keeps it, also when another has the same one.
 * Another gets the `slugify` form of its text from `@sgx4u/string`, or
 * `heading` when the text has no letter or digit, with `-1`, `-2` and so on
 * until it differs from every `id` in the HTML. These ids need not match the
 * anchors of a Markdown renderer. A heading with no text, such as one that
 * holds only an image, is left out, and so is one in a `template`, `noscript`
 * or `svg`. The text of a heading left inside another by a missing end tag is
 * not part of the outer one.
 *
 * Only the ids are written; the rest of the HTML stays as it was. This does
 * not sanitize, and `sanitizeHtml` removes ids by default, so call this after
 * it. Nothing throws.
 *
 * @example
 * addHtmlHeadingIds("<h2>Set up</h2><h2>Set up</h2>") // { html: '<h2 id="set-up">Set up</h2><h2 id="set-up-1">Set up</h2>', headings: [{ level: 2, text: "Set up", id: "set-up" }, { level: 2, text: "Set up", id: "set-up-1" }] }
 * addHtmlHeadingIds('<h1 id="top">Guide</h1>').headings // [{ level: 1, text: "Guide", id: "top" }]
 * @see {@link sanitizeHtml} Cleans HTML before the ids go in.
 * @see {@link findHtmlElements} Finds other elements.
 */
export function addHtmlHeadingIds(html: string): AddHtmlHeadingIdsResultType {
    const tags = new Map<HtmlElementNodeType, HtmlStartTagType>();
    const taken = new Set<string>();
    const nodes = readHtmlSource(html, (tag) => {
        const { id } = tag.element.attributes;
        if (id !== undefined) taken.add(id);
        tags.set(tag.element, tag);
    });
    const elements: HtmlElementNodeType[] = [];
    collectHeadings(nodes, elements);

    const headings: HtmlHeadingType[] = [];
    const edits: HtmlEditType[] = [];
    const counts = new Map<string, number>();
    for (const element of elements) {
        const text = collapseSpaces(
            readHtmlText(element.children, skippedInHeadings),
        );
        if (text === "") continue;

        let { id } = element.attributes;
        if (!id) {
            id = takeId(slugify(text) || "heading", taken, counts);
            edits.push(writeId(tags.get(element)!, id));
        }

        headings.push({ level: Number(element.name.charAt(1)), text, id });
    }

    return { html: applyHtmlEdits(html, edits), headings };
}

/** Gathers the headings a reader sees, in document order. */
function collectHeadings(
    nodes: readonly HtmlNodeType[],
    headings: HtmlElementNodeType[],
): void {
    for (const node of nodes) {
        if (node.type !== "element" || hiddenElements.has(node.name)) continue;
        if (/^h[1-6]$/.test(node.name)) headings.push(node);
        collectHeadings(node.children, headings);
    }
}

/**
 * The first of `slug`, `slug-1`, `slug-2` that is free. `counts` remembers
 * where the search for a slug stopped, so repeats are not tried again.
 */
function takeId(
    slug: string,
    taken: Set<string>,
    counts: Map<string, number>,
): string {
    let count = counts.get(slug) ?? 0;
    let id = count === 0 ? slug : `${slug}-${count}`;
    while (taken.has(id)) {
        count += 1;
        id = `${slug}-${count}`;
    }

    counts.set(slug, count);
    taken.add(id);

    return id;
}

/** The edit that puts the id on the start tag. */
function writeId(
    { nameEnd, values }: HtmlStartTagType,
    id: string,
): HtmlEditType {
    const span = values.get("id");
    if (span === undefined) {
        return {
            start: nameEnd,
            end: nameEnd,
            text: ` id="${escapeHtml(id)}"`,
        };
    }

    const { start, end, before, after } = span;

    return { start, end, text: `${before}${escapeHtml(id)}${after}` };
}
