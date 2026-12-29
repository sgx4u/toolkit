import { extendWordSet } from "../utils/word-set.util.js";
import { hiddenElements } from "../constants/html-elements.constant.js";
import { parseHtml } from "../parse-html/parse-html.js";
import type {
    HtmlElementNodeType,
    HtmlNodeType,
} from "../parse-html/parse-html.type.js";
import { collapseSpaces } from "../utils/collapse-spaces.util.js";
import { stringifyHtml } from "../stringify-html/stringify-html.js";

/**
 * How much text an element holds, how much of it is in links, and whether the
 * main part of the page, with text, is it or inside it.
 */
type TextSizeType = { text: number; link: number; hasMain: boolean };

/** What the paragraphs of a page say about the elements around them. */
type ScoresType = {
    /** The points an element gets for the paragraphs close to it. */
    scores: ReadonlyMap<HtmlElementNodeType, number>;
    /** The points of all paragraphs in an element, however deep. */
    totals: ReadonlyMap<HtmlElementNodeType, number>;
    parents: ReadonlyMap<HtmlNodeType, HtmlElementNodeType>;
};

/** The size of each element of a tree. */
type SizesType = ReadonlyMap<HtmlNodeType, TextSizeType>;

/** Words of a `class` or an `id` that name what surrounds the content. */
const boilerplateWords = /* @__PURE__ */ new Set(
    /* @__PURE__ */ "ad ads advert advertisement banner breadcrumb breadcrumbs comment comments consent cookie cookies disqus footer masthead menu modal nav navbar navigation newsletter pager pagination popup promo recommended related share sharing sidebar signup social sponsored subscribe toolbar".split(
        " ",
    ),
);

/** Values of `role` for what surrounds the content. */
const boilerplateRoles = /* @__PURE__ */ new Set(
    /* @__PURE__ */ "alert alertdialog banner complementary contentinfo dialog menu menubar navigation search".split(
        " ",
    ),
);

/** Elements that hold one paragraph of text. */
const paragraphElements = /* @__PURE__ */ new Set([
    "p",
    "pre",
    "blockquote",
    "li",
    "dd",
]);

/** Elements that go with the text beside them. */
const textElements = /* @__PURE__ */ extendWordSet(
    paragraphElements,
    "dl figure h1 h2 h3 h4 h5 h6 ol table ul",
);

/** Parts of a table, which mean nothing without it. */
const tableParts = /* @__PURE__ */ new Set([
    "tbody",
    "td",
    "tfoot",
    "thead",
    "tr",
]);

/** Elements that may hold an article, and so may hold text of their own. */
const containerElements = /* @__PURE__ */ new Set([
    "article",
    "body",
    "div",
    "main",
    "section",
    "td",
]);

/** The fewest characters that count as a paragraph and not as a label. */
const minimumParagraphLength = 25;

/**
 * Returns the main content of a web page: the article without the menus,
 * sidebars, comments and forms around it.
 *
 * Use it before `stripHtml`, or `htmlToMarkdown` of `@sgx4u/markdown`, to read
 * a page for search or for a model. The page's own `<main>` or its only
 * `<article>` is taken when there is one; without a `<main>`, the article also
 * needs a paragraph of at least 25 characters outside links, so the card of a
 * related post is not taken for the content. Otherwise the element with the
 * most paragraphs outside links is taken, with the headings, paragraphs, lists
 * and tables beside it, and the elements there that read like a part of the
 * same text. Page builders often put each paragraph in boxes of its own, so a
 * box further out is taken instead when it adds more than half as much
 * paragraph text as is held so far; the `div`, `section` and other boxes
 * directly in it that are mostly links are left out. A smaller part of the text
 * kept apart in boxes of its own can be missed.
 *
 * Scripts, styles, `template`, `noscript`, `iframe`, `svg`, `nav`, dialogs,
 * buttons and elements with `hidden` or `aria-hidden="true"` are left out, also
 * inside `pre` and `code`, so an embedded video or an inline diagram is not in
 * the result. CSS such as `display:none` is not read. Outside those two,
 * `footer`, `form`, a `header` or `aside` that is not in the article, and
 * elements whose `class`, `id` or `role` names them as a menu, a sidebar,
 * comments and the like are left out too. Any of these is kept when it holds
 * more than half the text of the page, not counting what is always left out,
 * and `class` and `id` words do not remove the `<main>` or a box around it.
 * Page builders call every block a `widget`, so that word alone leaves nothing
 * out; `widget-area` does. A class that starts with `tag-`, `category-`,
 * `product_tag-`, `product_cat-`, `has-`, `no-` or `with-` names a topic or a
 * feature of a page, so it is not read.
 *
 * It is a guess that suits articles, documentation and posts, and less so a
 * home page or a list of products. The HTML is not made safe: pass it to
 * `sanitizeHtml` before showing it. The title is often outside the content;
 * `extractHtmlMetadata` reads it. Nothing throws.
 *
 * @returns The HTML of the content, or `undefined` when no part of the page
 * reads like one.
 * @example
 * extractMainHtml("<nav><a href='/'>Home</a></nav><main><h1>Hi</h1><p>Text.</p></main>") // "<main><h1>Hi</h1><p>Text.</p></main>"
 * extractMainHtml("<nav><a href='/'>Home</a></nav>") // undefined
 * @see {@link stripHtml} Returns the readable text of the result.
 * @see {@link sanitizeHtml} Makes the result safe to show.
 * @see {@link extractHtmlMetadata} Reads the title, the description and the picture.
 */
export function extractMainHtml(html: string): string | undefined {
    const page = parseHtml(html);
    const nodes = removeBoilerplate(page, measure(page));
    const sizes = measure(nodes);
    const content = findMarkedContent(nodes, sizes);
    if (content !== undefined) return stringifyHtml([content]);

    const found = findScoredContent(nodes, sizes);

    return found.length === 0 ? undefined : stringifyHtml(found);
}

/** Counts the characters of text in every element of a tree. */
function measure(
    nodes: readonly HtmlNodeType[],
): Map<HtmlNodeType, TextSizeType> {
    const sizes = new Map<HtmlNodeType, TextSizeType>();
    const visit = (node: HtmlNodeType): TextSizeType => {
        const size = { text: 0, link: 0, hasMain: false };
        if (node.type === "text") {
            size.text = collapseSpaces(node.text).length;
        } else if (node.type === "element" && !isNeverContent(node)) {
            for (const child of node.children) {
                const inner = visit(child);
                size.text += inner.text;
                size.link += inner.link;
                size.hasMain ||= inner.hasMain;
            }

            if (node.name === "a") size.link = size.text;
            size.hasMain ||= size.text > 0 && isMain(node);
        }

        sizes.set(node, size);

        return size;
    };
    for (const node of nodes) visit(node);

    return sizes;
}

/** Copies a tree without what is not content. */
function removeBoilerplate(
    page: readonly HtmlNodeType[],
    sizes: SizesType,
): HtmlNodeType[] {
    const total = page.reduce((sum, node) => sum + sizes.get(node)!.text, 0);
    const clean = (
        nodes: readonly HtmlNodeType[],
        isInContent: boolean,
        isCode: boolean,
    ): HtmlNodeType[] =>
        nodes.flatMap((node): HtmlNodeType[] => {
            if (node.type === "text") return [node];
            if (node.type === "comment" || isNeverContent(node)) return [];
            // A highlighter marks code with words such as `comment`, so
            // words and roles are not read inside code.
            const isInCode =
                isCode || node.name === "pre" || node.name === "code";
            const { text, hasMain } = sizes.get(node)!;
            const isMost = text * 2 > total;
            if (
                !isInCode &&
                !isMost &&
                isBoilerplate(node, isInContent, hasMain)
            ) {
                return [];
            }

            return [
                {
                    ...node,
                    children: clean(
                        node.children,
                        isInContent || isMarked(node),
                        isInCode,
                    ),
                },
            ];
        });

    return clean(page, false, false);
}

/** Whether an element is no part of the text a reader sees. */
function isNeverContent({ name, attributes }: HtmlElementNodeType): boolean {
    return (
        hiddenElements.has(name) ||
        name === "button" ||
        name === "dialog" ||
        name === "nav" ||
        attributes.hidden !== undefined ||
        attributes["aria-hidden"] === "true"
    );
}

/** Whether an element, by its name or its words, surrounds the content. */
function isBoilerplate(
    { name, attributes }: HtmlElementNodeType,
    isInContent: boolean,
    hasMain: boolean,
): boolean {
    if (name === "footer" || name === "form") return true;
    // Inside an article a header has its title, and an aside a remark.
    if (!isInContent && (name === "header" || name === "aside")) return true;
    if (boilerplateRoles.has(attributes.role ?? "")) return true;

    // The `id` of a heading repeats its text, and the words of the main part,
    // or of a box around it, name its layout.
    if (hasMain || /^h[1-6]$/.test(name)) return false;

    // Such a class says what a post is about or holds, not what it is.
    const classes = (attributes.class ?? "").replaceAll(
        /(?<!\S)(?:category|has|no|product_cat|product_tag|tag|with)-\S*/g,
        "",
    );
    // Digits may follow a word, as in `sidebar-2` or `ad3`. Letters with digits
    // before or among them are a generated name, such as `css-4ad2x`.
    const words =
        `${classes} ${attributes.id ?? ""}`
            .replaceAll(/([a-z])([A-Z])/g, "$1 $2")
            .toLowerCase()
            .match(/(?<![a-z0-9])[a-z]+(?=[0-9]*(?![a-z0-9]))/g) ?? [];

    // Page builders call every block a widget, so only the area that holds
    // the widgets of a sidebar is named by that word.
    return words.some(
        (word, index) =>
            boilerplateWords.has(word) ||
            (word === "area" && words[index - 1] === "widget"),
    );
}

/** Whether the page marks an element as its content. */
function isMarked(node: HtmlElementNodeType): boolean {
    return node.name === "article" || isMain(node);
}

/** Whether the page marks an element as its main part. */
function isMain({ name, attributes }: HtmlElementNodeType): boolean {
    return name === "main" || attributes.role === "main";
}

/** The one `main` or `article` of a page, or `undefined`. */
function findMarkedContent(
    nodes: readonly HtmlNodeType[],
    sizes: SizesType,
): HtmlElementNodeType | undefined {
    const mains = listMarked(nodes, (node) => node.name !== "article", sizes);
    const main = mains.length === 1 ? mains[0] : undefined;
    const articles = listMarked(
        main?.children ?? nodes,
        (node) => node.name === "article",
        sizes,
    );
    const article = articles.length === 1 ? articles[0] : undefined;
    if (article === undefined) return main;
    // Without a main part, a lone article may be the card of another post.
    if (main === undefined) {
        return hasParagraph(article, sizes) ? article : undefined;
    }

    // A page may put one article in its main part, and more around it.
    return sizes.get(article)!.text * 2 > sizes.get(main)!.text
        ? article
        : main;
}

/** The outermost marked elements that hold text. */
function listMarked(
    nodes: readonly HtmlNodeType[],
    isWanted: (node: HtmlElementNodeType) => boolean,
    sizes: SizesType,
): HtmlElementNodeType[] {
    return nodes.flatMap((node) => {
        if (node.type !== "element" || sizes.get(node)!.text === 0) return [];

        return isMarked(node) && isWanted(node)
            ? [node]
            : listMarked(node.children, isWanted, sizes);
    });
}

/** Whether an element, or one inside it, holds a paragraph outside links. */
function hasParagraph(node: HtmlNodeType, sizes: SizesType): boolean {
    return (
        node.type === "element" &&
        (readParagraphLength(node, sizes) >= minimumParagraphLength ||
            node.children.some((child) => hasParagraph(child, sizes)))
    );
}

/** The element with the most paragraphs, and what belongs to it beside it. */
function findScoredContent(
    nodes: readonly HtmlNodeType[],
    sizes: SizesType,
): HtmlNodeType[] {
    const { scores, totals, parents } = scoreParagraphs(nodes, sizes);
    const weigh = (node: HtmlElementNodeType): number => {
        const { text, link } = sizes.get(node)!;

        return (scores.get(node) ?? 0) * (1 - link / Math.max(text, 1));
    };
    let best: HtmlElementNodeType | undefined;
    let bestScore = 0;
    for (const node of scores.keys()) {
        const score = weigh(node);
        if (score > bestScore) {
            best = node;
            bestScore = score;
        }
    }

    // Each paragraph may be in boxes of its own, as page builders write them.
    // A box further out is taken when the text it adds is more than half of
    // what is held so far.
    const scored = best;
    let above = best && parents.get(best);
    while (above !== undefined) {
        if (totals.get(above)! > totals.get(best!)! * 1.5) best = above;
        above = parents.get(above);
    }

    const widened = best === scored ? undefined : best;
    while (best !== undefined && tableParts.has(best.name)) {
        best = parents.get(best);
    }

    const siblings = (best && parents.get(best)?.children) ?? nodes;

    // Without a box around the text, its paragraphs are what counts.
    if (
        best === undefined &&
        !siblings.some((node) => isParagraph(node, sizes))
    )
        return [];

    const found = siblings.filter(
        (node) =>
            node === best ||
            (node.type === "element" &&
                // Without a best element, every weight reaches the share of 0.
                ((best !== undefined && weigh(node) >= bestScore / 5) ||
                    (textElements.has(node.name) &&
                        isMostlyText(node, sizes)))),
    );

    // A box further out may hold a menu beside the text.
    return found.map((node) =>
        node === widened
            ? {
                  ...widened,
                  children: widened.children.filter(
                      (child) =>
                          child.type !== "element" ||
                          !containerElements.has(child.name) ||
                          isMostlyText(child, sizes),
                  ),
              }
            : node,
    );
}

/** Gives every element the points of the paragraphs in it. */
function scoreParagraphs(
    nodes: readonly HtmlNodeType[],
    sizes: SizesType,
): ScoresType {
    const scores = new Map<HtmlElementNodeType, number>();
    const totals = new Map<HtmlElementNodeType, number>();
    const parents = new Map<HtmlNodeType, HtmlElementNodeType>();
    const visit = (
        node: HtmlNodeType,
        above: readonly HtmlElementNodeType[],
    ): number => {
        if (node.type !== "element") return 0;
        if (above[0] !== undefined) parents.set(node, above[0]);
        // A paragraph speaks for its parent, and less for those above it. A
        // `div` with text of its own is both.
        const holders = containerElements.has(node.name)
            ? [node, ...above]
            : above;
        const length = readParagraphLength(node, sizes);
        const points =
            length >= minimumParagraphLength
                ? 1 + Math.min(length / 100, 5)
                : 0;
        if (points > 0) {
            for (const [index, holder] of holders.entries()) {
                const previous = scores.get(holder) ?? 0;
                scores.set(holder, previous + points / (index + 1));
            }
        }

        let total = points;
        for (const child of node.children) {
            total += visit(child, [node, ...above.slice(0, 1)]);
        }

        totals.set(node, total);

        return total;
    };
    for (const node of nodes) visit(node, []);

    return { scores, totals, parents };
}

/** Whether a node is a paragraph and not a label. */
function isParagraph(node: HtmlNodeType, sizes: SizesType): boolean {
    return (
        node.type === "element" &&
        node.name === "p" &&
        isMostlyText(node, sizes) &&
        sizes.get(node)!.text >= minimumParagraphLength
    );
}

/** Whether most of the text of an element is outside links. */
function isMostlyText(node: HtmlNodeType, sizes: SizesType): boolean {
    const { text, link } = sizes.get(node)!;

    return link * 2 <= text;
}

/** The length of the paragraph an element is, or holds in no box of its own. */
function readParagraphLength(
    node: HtmlElementNodeType,
    sizes: SizesType,
): number {
    if (containerElements.has(node.name)) return countOwnText(node, sizes);
    if (!paragraphElements.has(node.name)) return 0;
    const { text, link } = sizes.get(node)!;

    return text - link;
}

/** Counts the text of an element that is in no block of its own. */
function countOwnText(node: HtmlElementNodeType, sizes: SizesType): number {
    let length = 0;
    for (const child of node.children) {
        const isInline =
            child.type === "text" ||
            (child.type === "element" &&
                /^(?:b|code|em|i|span|strong)$/.test(child.name));
        if (isInline) length += sizes.get(child)!.text;
    }

    return length;
}
