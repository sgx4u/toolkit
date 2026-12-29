import { extractHeadings } from "@sgx4u/markdown";
import { maskCode, maskComments } from "../../utils/mask-code.util.js";

/**
 * Lists what `#…` can point to in a Markdown page: every `id` and `name`
 * written in HTML, and the anchor GitHub gives each heading. An HTML `<h1>` to
 * `<h6>` element is a heading too, with an `id` or without one.
 */
export function listAnchors(text: string): Set<string> {
    const masked = maskComments(maskCode(text));
    const anchors = new Set(extractHeadings(text).map(({ anchor }) => anchor));

    for (const slug of listHtmlHeadingSlugs(text, masked)) {
        // GitHub numbers a repeated heading, whichever way it is written.
        let anchor = slug;
        for (let count = 1; anchors.has(anchor); count += 1) {
            anchor = `${slug}-${count}`;
        }

        anchors.add(anchor);
    }

    for (const [, id] of masked.matchAll(
        /<[a-z][^<>]*?\b(?:id|name)=["']([^"']+)["']/giu,
    )) {
        anchors.add(id as string);
    }

    return anchors;
}

/** An `<h1>` to `<h6>` element; the next opening one ends the search. */
const HTML_HEADING =
    /<h([1-6])(?=[\s>])[^<>]*>((?:(?!<h[1-6][\s>])[\s\S])*?)<\/h\1\s*>/giu;

const ENTITIES: Readonly<Record<string, string>> = {
    "&amp;": "&",
    "&lt;": "<",
    "&gt;": ">",
    "&quot;": '"',
    "&#39;": "'",
};

/**
 * The slug of each HTML heading, from its text without tags, as written:
 * GitHub reads no Markdown in it and does not trim it. The masked page says
 * which headings there are, and the written one has the code they hold.
 */
function listHtmlHeadingSlugs(text: string, masked: string): string[] {
    return [...masked.matchAll(HTML_HEADING)].map((match) => {
        const [element, , inner = ""] = match;
        const end = match.index + element.lastIndexOf("</");

        return maskComments(text.slice(end - inner.length, end))
            .replaceAll(/<[^<>]*>/gu, "")
            .replaceAll(
                /&(?:amp|lt|gt|quot|#39);/gu,
                (entity) => ENTITIES[entity] as string,
            )
            .toLowerCase()
            .replaceAll(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, "")
            .replaceAll(" ", "-");
    });
}
