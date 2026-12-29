import { extendWordSet } from "./word-set.util.js";
import { hiddenElements } from "../constants/html-elements.constant.js";
import type {
    HtmlElementNodeType,
    HtmlNodeType,
} from "../parse-html/parse-html.type.js";
import { collapseSpaces } from "./collapse-spaces.util.js";
import { readHtmlText } from "./html-text.util.js";
import { getUrlScheme } from "../get-url-scheme/get-url-scheme.js";

/** A link inside a link, as a table allows, has its own text. */
const skippedInLinks: ReadonlySet<string> = /* @__PURE__ */ extendWordSet(
    hiddenElements,
    "a",
);

/** The links of a page and the `href` of its first `<base>` that has one. */
type FoundType = { links: HtmlElementNodeType[]; baseHref?: string };

/** Gathers the elements with a link and the first `<base href>`. */
export function collectLinks(
    nodes: readonly HtmlNodeType[],
    found: FoundType = { links: [] },
): FoundType {
    for (const node of nodes) {
        if (node.type !== "element" || node.name === "template") continue;
        const { name, attributes, children } = node;
        if (name === "base" && attributes.href !== undefined) {
            found.baseHref ??= attributes.href;
        }

        const isLink = name === "a" || name === "area";
        if (isLink && attributes.href !== undefined) found.links.push(node);
        collectLinks(children, found);
    }

    return found;
}

/** The address of one link, or `undefined` when it gives none. */
export function readLinkAddress(
    href: string,
    base: string | undefined,
): string | undefined {
    if (href === "") return undefined;
    if (base !== undefined && URL.canParse(base)) {
        return URL.canParse(href, base) ? new URL(href, base).href : undefined;
    }

    // Without a base that can be read, only a full address can be judged.
    const isReadable = getUrlScheme(href) === undefined || URL.canParse(href);

    return isReadable ? href : undefined;
}

/** The text of a link on one line, or the `alt` of its pictures. */
export function readLinkText({
    name,
    attributes,
    children,
}: HtmlElementNodeType): string {
    if (name === "area") return collapseSpaces(attributes.alt ?? "");
    const text = collapseSpaces(readHtmlText(children, skippedInLinks));
    if (text !== "") return text;

    const alts: string[] = [];
    collectAlts(children, alts);

    return collapseSpaces(alts.join(" "));
}

/** Gathers the `alt` of the pictures a reader sees. */
function collectAlts(nodes: readonly HtmlNodeType[], alts: string[]): void {
    for (const node of nodes) {
        if (node.type !== "element" || skippedInLinks.has(node.name)) continue;
        if (node.name === "img") alts.push(node.attributes.alt ?? "");
        collectAlts(node.children, alts);
    }
}
