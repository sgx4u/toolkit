import type { HtmlNodeType } from "../parse-html/parse-html.type.js";

export type FindHtmlElementsArgumentsType = {
    /** The tree to search, such as the result of `parseHtml`. */
    nodes: readonly HtmlNodeType[];

    /**
     * A CSS selector made of tag names, `*`, `#id`, `.class`, `[attribute]`
     * and `[attribute="value"]`, joined by a space or `>`, in a list with
     * commas.
     */
    selector: string;
};
