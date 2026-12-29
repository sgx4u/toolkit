import {
    rawTextElements,
    voidElements,
} from "../constants/html-elements.constant.js";
import { unescapeHtmlEntities } from "../unescape-html-entities/unescape-html-entities.js";
import { unescapeHtmlEntityText } from "../utils/html-entities.util.js";
import type {
    HtmlElementNodeType,
    HtmlNodeType,
    HtmlTextNodeType,
} from "./parse-html.type.js";

/** The deepest an element can sit. Deeper elements are added without content. */
const maximumDepth = 500;

/** Which open elements a start tag ends, and the elements that stop the search. */
type ImpliedEndType = { closes: string[]; stopAt: string[] };

const paragraphEnd: ImpliedEndType = {
    closes: ["p"],
    stopAt: ["table", "td", "th", "caption", "button", "object", "template"],
};
const descriptionEnd: ImpliedEndType = {
    closes: ["dt", "dd"],
    stopAt: ["dl", "table"],
};
const cellEnd: ImpliedEndType = {
    closes: ["caption", "colgroup", "td", "th"],
    stopAt: ["tr", "table"],
};
const sectionEnd: ImpliedEndType = {
    closes: [
        "caption",
        "colgroup",
        "thead",
        "tbody",
        "tfoot",
        "tr",
        "td",
        "th",
    ],
    stopAt: ["table"],
};
const columnsEnd: ImpliedEndType = {
    closes: ["caption", "colgroup"],
    stopAt: ["table"],
};
const rubyEnd: ImpliedEndType = {
    closes: ["rp", "rt"],
    stopAt: ["ruby", "rtc"],
};

const impliedEnds: ReadonlyMap<string, ImpliedEndType> =
    /* @__PURE__ */ new Map([
        ["li", { closes: ["li"], stopAt: ["ul", "ol", "menu", "table"] }],
        ["dt", descriptionEnd],
        ["dd", descriptionEnd],
        [
            "tr",
            {
                closes: ["caption", "colgroup", "tr", "td", "th"],
                stopAt: ["table", "thead", "tbody", "tfoot"],
            },
        ],
        ["td", cellEnd],
        ["th", cellEnd],
        ["thead", sectionEnd],
        ["tbody", sectionEnd],
        ["tfoot", sectionEnd],
        ["caption", columnsEnd],
        ["colgroup", columnsEnd],
        ["col", { closes: ["caption"], stopAt: ["table"] }],
        ["option", { closes: ["option"], stopAt: ["select", "optgroup"] }],
        ["optgroup", { closes: ["option", "optgroup"], stopAt: ["select"] }],
        ["rp", rubyEnd],
        ["rt", rubyEnd],
        ["a", { closes: ["a"], stopAt: ["table", "td", "th", "caption"] }],
    ]);

/** Start tags that end an open paragraph. */
const paragraphClosers: ReadonlySet<string> = /* @__PURE__ */ new Set(
    /* @__PURE__ */ "address article aside blockquote details dialog div dl fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hgroup hr li main menu nav ol p pre search section summary table ul".split(
        " ",
    ),
);

/** Start tags that leave an open `head` open. */
const headElements: ReadonlySet<string> = /* @__PURE__ */ new Set(
    /* @__PURE__ */ "base basefont bgsound head html link meta noframes noscript script style template title".split(
        " ",
    ),
);

/** `h1` to `h6`. */
const headingName = /^h[1-6]$/;

/** The tree being built. */
type TreeType = {
    nodes: HtmlNodeType[];
    open: HtmlElementNodeType[];
    /** Start tags past the depth limit, by name, whose end tags are ignored. */
    flattened: Map<string, number>;
    /** Told of every start tag, when the caller wants to know where it is. */
    onStartTag?: ((tag: HtmlStartTagType) => void) | undefined;
    /** Told of every run of text outside the raw text elements. */
    onText?: ((run: HtmlTextRunType) => void) | undefined;
};

/** Where to write an attribute value, and what to put around it. */
export type HtmlValueSpanType = {
    start: number;
    end: number;
    before: string;
    after: string;
};

/** One run of text as written, and the node its decoded text is part of. */
export type HtmlTextRunType = {
    node: HtmlTextNodeType;
    start: number;
    end: number;
};

/** A start tag with where it can be edited. */
export type HtmlStartTagType = {
    /** The node in the tree, whose content is filled in as parsing goes on. */
    element: HtmlElementNodeType;
    /** Where the tag name ends. */
    nameEnd: number;
    /** The value of each attribute, in the order they are written. */
    values: ReadonlyMap<string, HtmlValueSpanType>;
};

/**
 * Parses HTML into a tree of elements, text and comments.
 *
 * The parser is tolerant: every text has a tree, and `""` gives `[]`. Void
 * elements take no content, and neither does `<path />` or another self-closing
 * element of `svg` and `math`. The content of `script`, `style`, `textarea`,
 * `title` and the other raw text elements is one text node.
 *
 * An end tag may be left out where HTML allows it: `p`, `li`, `tr`, `td`, `th`,
 * `dt`, `dd`, `option`, `optgroup`, `rt`, `rp`, `thead`, `tbody`, `tfoot`,
 * `caption` and `colgroup` end where a start tag shows they are over, and
 * `head` ends at the first element that does not belong in it. A heading end
 * tag ends the open heading, whatever its level; unlike in a browser, a heading
 * start tag does not. `</br>` is a line break, as in a browser. Another stray
 * end tag is ignored, and inside a table so is one that names an element around
 * the table, except `</template>`. An open element ends with the document, and
 * a tag the document ends inside is dropped. A doctype is dropped. Past 500
 * levels an element is added empty and its content follows it. This is not the
 * full HTML tree construction: there is no implied `html`, `body` or `tbody`.
 * Nothing throws.
 *
 * @example
 * parseHtml('<a href="/x">Hi</a>') // [{ type: "element", name: "a", attributes: { href: "/x" }, children: [{ type: "text", text: "Hi" }] }]
 * parseHtml("<p>a<p>b").length // 2
 * @see {@link sanitizeHtml} Removes what is not on an allowlist.
 * @see {@link stripHtml} Returns the readable text.
 * @see {@link stringifyHtml} Writes a tree back as HTML.
 * @see {@link findHtmlElements} Finds elements of a tree by a selector.
 */
export function parseHtml(html: string): HtmlNodeType[] {
    return readTree(html);
}

/**
 * Parses as `parseHtml` does and tells of every start tag and run of text it
 * reads, with positions in `html` as it is given, so that the text can be
 * edited in place.
 */
export function readHtmlSource(
    html: string,
    onStartTag?: (tag: HtmlStartTagType) => void,
    onText?: (run: HtmlTextRunType) => void,
): HtmlNodeType[] {
    const toOriginal = mapPositions(html);

    const mapRun =
        onText &&
        (({ node, start, end }: HtmlTextRunType) =>
            onText({ node, start: toOriginal(start), end: toOriginal(end) }));

    const mapStartTag =
        onStartTag &&
        (({ element, nameEnd, values }: HtmlStartTagType) => {
            const mapped = [...values].map(
                ([name, span]): [string, HtmlValueSpanType] => [
                    name,
                    {
                        ...span,
                        start: toOriginal(span.start),
                        end: toOriginal(span.end),
                    },
                ],
            );
            onStartTag({
                element,
                nameEnd: toOriginal(nameEnd),
                values: new Map(mapped),
            });
        });

    return readTree(html, mapStartTag, mapRun);
}

/** Builds the tree of the text. */
function readTree(
    html: string,
    onStartTag?: (tag: HtmlStartTagType) => void,
    onText?: (run: HtmlTextRunType) => void,
): HtmlNodeType[] {
    const source = html.replaceAll(/\r\n?/g, "\n").replaceAll("\0", "\uFFFD");
    const tree: TreeType = {
        nodes: [],
        open: [],
        flattened: new Map(),
        onStartTag,
        onText,
    };
    let index = 0;
    while (index < source.length) index = readNext(source, index, tree);

    return tree.nodes;
}

/**
 * Turns a position in the text with `\n` line breaks into one in `html`,
 * where a `\r\n` is two characters.
 */
function mapPositions(html: string): (position: number) => number {
    const breaks = [...html.matchAll(/\r\n/g)].map(
        (match, count) => match.index - count,
    );

    return (position) => {
        let low = 0;
        let high = breaks.length;
        while (low < high) {
            const middle = (low + high) >> 1;
            if (breaks[middle]! < position) low = middle + 1;
            else high = middle;
        }

        return position + low;
    };
}

/** Reads the text or the markup at `index` and returns where it ends. */
function readNext(source: string, index: number, tree: TreeType): number {
    if (!startsMarkup(source, index)) return readText(source, index, tree);
    if (source.startsWith("<!--", index)) {
        return readComment(source, index, tree);
    }

    const isEndTag = source.charAt(index + 1) === "/";
    const nameStart = index + (isEndTag ? 2 : 1);
    if (!/[a-z]/i.test(source.charAt(nameStart))) {
        return readDeclaration(source, index, tree);
    }

    return readTag({ source, nameStart, isEndTag, tree });
}

/**
 * Whether a tag, comment or declaration starts at `index`. A `</` that ends the
 * document is text, as in a browser.
 */
function startsMarkup(source: string, index: number): boolean {
    const markup = /<(?:[a-z!?]|\/[\s\S])/iy;
    markup.lastIndex = index;

    return markup.test(source);
}

/** Adds the text up to the next markup. */
function readText(source: string, index: number, tree: TreeType): number {
    let end = source.indexOf("<", index + 1);
    while (end !== -1 && !startsMarkup(source, end)) {
        end = source.indexOf("<", end + 1);
    }

    if (end === -1) end = source.length;
    const node = appendText(
        tree,
        unescapeHtmlEntities(source.slice(index, end)),
    );
    tree.onText?.({ node, start: index, end });

    return end;
}

/** Adds text, joined to a text node that is already last, and returns it. */
function appendText(tree: TreeType, text: string): HtmlTextNodeType {
    const children = tree.open.at(-1)?.children ?? tree.nodes;
    const last = children.at(-1);
    if (last?.type === "text") {
        last.text += text;
        return last;
    }

    const node: HtmlTextNodeType = { type: "text", text };
    children.push(node);

    return node;
}

/** Adds the comment that starts at `index`. */
function readComment(source: string, index: number, tree: TreeType): number {
    const start = index + 4;
    const short = /-?>/y;
    short.lastIndex = start;
    const long = /--!?>/g;
    long.lastIndex = start;
    const match = short.exec(source) ?? long.exec(source);
    addComment(tree, source.slice(start, match?.index ?? source.length));

    return match === null ? source.length : match.index + match[0].length;
}

/** Adds a comment node. */
function addComment(tree: TreeType, text: string): void {
    const children = tree.open.at(-1)?.children ?? tree.nodes;
    children.push({ type: "comment", text });
}

/** Reads `<!…>`, `<?…>` and `</` without a name, which end at the next `>`. */
function readDeclaration(
    source: string,
    index: number,
    tree: TreeType,
): number {
    let end = source.indexOf(">", index + 2);
    if (end === -1) end = source.length;
    // The comment of `<?x>` keeps its question mark, as in a browser.
    const start = source.charAt(index + 1) === "?" ? index + 1 : index + 2;
    const text = source.slice(start, end);
    if (!/^doctype/i.test(text) && end !== index + 2) addComment(tree, text);

    return end + 1;
}

/** Reads a start tag or an end tag and puts it in the tree. */
function readTag({
    source,
    nameStart,
    isEndTag,
    tree,
}: {
    source: string;
    nameStart: number;
    isEndTag: boolean;
    tree: TreeType;
}): number {
    const namePattern = /[^\t\n\f />]*/y;
    namePattern.lastIndex = nameStart;
    const name = namePattern.exec(source)![0].toLowerCase();
    const nameEnd = namePattern.lastIndex;
    const values =
        tree.onStartTag === undefined || isEndTag
            ? undefined
            : new Map<string, HtmlValueSpanType>();
    const tag = readAttributes(source, nameEnd, values);
    if (tag === undefined) return source.length;
    // As a browser does, `</br>` is read as `<br>`.
    if (isEndTag && name !== "br") {
        closeElement(tree, name);
        return tag.end;
    }

    const element: HtmlElementNodeType = {
        type: "element",
        name,
        attributes: isEndTag ? {} : tag.attributes,
        children: [],
    };
    // Only SVG and MathML read `<x />` as an empty element.
    const isForeignEmpty =
        tag.isSelfClosing && (isForeign(name) || tree.open.some(isInForeign));
    insertElement(tree, element, isForeignEmpty);
    if (values !== undefined) tree.onStartTag!({ element, nameEnd, values });
    if (rawTextElements.has(name) && !isForeignEmpty) {
        return readRawText(source, tag.end, element);
    }

    // A line break right after `<pre>` is not part of its text.
    return name === "pre" && source.charAt(tag.end) === "\n"
        ? tag.end + 1
        : tag.end;
}

/**
 * Reads the attributes of a tag up to its `>`, or `undefined` when the
 * document ends first. The first of two equal names counts.
 */
function readAttributes(
    source: string,
    start: number,
    spans?: Map<string, HtmlValueSpanType>,
):
    | {
          attributes: Record<string, string>;
          end: number;
          isSelfClosing: boolean;
      }
    | undefined {
    const gap = /[\t\n\f /]*/y;
    const namePattern = /[^\t\n\f />][^\t\n\f />=]*/y;
    const equals = /[\t\n\f ]*=[\t\n\f ]*/y;
    const valuePattern = /"([^"]*)"|'([^']*)'|(?!["'])[^\t\n\f >]*/y;
    const attributes = new Map<string, string>();
    let index = start;
    for (;;) {
        gap.lastIndex = index;
        const skipped = gap.exec(source)![0];
        index = gap.lastIndex;
        if (source.charAt(index) === ">") {
            return {
                attributes: Object.fromEntries(attributes),
                end: index + 1,
                isSelfClosing: skipped.endsWith("/"),
            };
        }

        namePattern.lastIndex = index;
        const name = namePattern.exec(source)?.[0].toLowerCase();
        if (name === undefined) return undefined;
        index = namePattern.lastIndex;

        let value = "";
        // An attribute without a value takes one right after its name.
        let span = { start: index, end: index, before: '="', after: '"' };
        equals.lastIndex = index;
        if (equals.test(source)) {
            valuePattern.lastIndex = equals.lastIndex;
            const match = valuePattern.exec(source);
            if (match === null) return undefined;
            value = match[1] ?? match[2] ?? match[0];
            index = valuePattern.lastIndex;
            const quote = match[1] ?? match[2];
            const inset = quote === undefined ? 0 : 1;
            const mark = quote === undefined ? '"' : "";
            span = {
                start: match.index + inset,
                end: index - inset,
                before: mark,
                after: mark,
            };
        }
        if (!attributes.has(name)) {
            attributes.set(name, decodeAttribute(value));
            spans?.set(name, span);
        }
    }
}

/** Ends the open element of this name, with everything inside it. */
function closeElement(tree: TreeType, name: string): void {
    const flattened = tree.flattened.get(name) ?? 0;
    if (flattened > 0) {
        tree.flattened.set(name, flattened - 1);
        return;
    }

    // As in a browser, `</h3>` also ends an open `h2`.
    const isHeading = headingName.test(name);
    for (let index = tree.open.length - 1; index >= 0; index -= 1) {
        const open = tree.open[index]!.name;
        if (open === name || (isHeading && headingName.test(open))) {
            closeFrom(tree, index);
            return;
        }
        // As in a browser, a stray end tag in a table ends nothing around it.
        if (open === "table" && name !== "template") return;
    }
}

/** Whether an element of this name starts SVG or MathML. */
function isForeign(name: string): boolean {
    return name === "svg" || name === "math";
}

/** Whether an open element puts its content in SVG or MathML. */
function isInForeign(element: HtmlElementNodeType): boolean {
    return isForeign(element.name);
}

/** Decodes a value. As a browser does, `&copy=1` in an address stays. */
function decodeAttribute(value: string): string {
    return unescapeHtmlEntityText({
        text: value,
        level: "html5",
        isAttribute: true,
    });
}

/** Closes the open element at `index` and everything inside it. */
function closeFrom(tree: TreeType, index: number): void {
    tree.open.length = index;
    tree.flattened.clear();
}

/** Adds an element, after ending what its start tag implies. */
function insertElement(
    tree: TreeType,
    element: HtmlElementNodeType,
    isForeignEmpty: boolean,
): void {
    const { name } = element;
    // Every open `head` ends, so a written tree is read the same way again.
    while (tree.open.at(-1)?.name === "head" && !headElements.has(name)) {
        closeFrom(tree, tree.open.length - 1);
    }

    const implied = impliedEnds.get(name);
    if (implied !== undefined) closeImplied(tree, implied);
    if (paragraphClosers.has(name)) closeImplied(tree, paragraphEnd);

    (tree.open.at(-1)?.children ?? tree.nodes).push(element);
    if (voidElements.has(name) || rawTextElements.has(name) || isForeignEmpty) {
        return;
    }
    if (tree.open.length >= maximumDepth) {
        tree.flattened.set(name, (tree.flattened.get(name) ?? 0) + 1);
        return;
    }

    tree.open.push(element);
}

/** Closes the outermost element of `closes` that is inside every `stopAt`. */
function closeImplied(
    tree: TreeType,
    { closes, stopAt }: ImpliedEndType,
): void {
    let found: number | undefined;
    for (let index = tree.open.length - 1; index >= 0; index -= 1) {
        const { name } = tree.open[index]!;
        if (closes.includes(name)) found = index;
        else if (stopAt.includes(name)) break;
    }

    if (found !== undefined) closeFrom(tree, found);
}

/** Gives a raw text element its one text node and returns where it ends. */
function readRawText(
    source: string,
    start: number,
    element: HtmlElementNodeType,
): number {
    const { name } = element;
    const endTag = new RegExp(`</${name}(?=[\\t\\n\\f />])`, "gi");
    endTag.lastIndex = start;
    const end =
        name === "plaintext"
            ? source.length
            : (endTag.exec(source)?.index ?? source.length);
    let text = source.slice(start, end);
    // Only these two read references.
    if (name === "textarea" || name === "title") {
        text = unescapeHtmlEntities(text);
    }
    if (name === "textarea") text = text.replace(/^\n/, "");
    if (text !== "") element.children.push({ type: "text", text });

    return end;
}
