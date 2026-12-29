import type { ChunkType } from "../types/chunk.type.js";
import {
    describeIndent,
    findAtoms,
    packAtoms,
    paragraphRank,
} from "../utils/atoms.util.js";
import type { AtomType } from "../utils/atoms.util.js";
import { readChunkOptions } from "../utils/chunk-options.util.js";
import { findLastFit } from "../utils/last-fit.util.js";
import { trimRange } from "../utils/range.util.js";
import type { RangeType } from "../utils/range.util.js";
import type { ChunkHtmlArgumentsType } from "./chunk-html.type.js";

/**
 * One node of the HTML tree. A `"tag"` is markup that holds nothing: a void
 * element, a declaration or a closing tag that closes nothing. `openEnd` and
 * `closeStart` mark the content of an element or a comment. `holdsForeign`
 * tells whether the elements inside are SVG or MathML, and `holdsBlock` whether
 * a block element is among them.
 */
type HtmlNodeType = RangeType & {
    kind: "element" | "text" | "raw-text" | "comment" | "cdata" | "tag";
    name: string;
    openEnd: number;
    closeStart: number;
    holdsForeign: boolean;
    holdsBlock: boolean;
    children: HtmlNodeType[];
};

/** The markup written before and after the content of a chunk. */
type WrapperType = { before: string; after: string };

/** The elements open from the position `from` on, as the markup to write around a chunk. */
type MarkType = { from: number; wrapper: WrapperType };

/**
 * A stretch of a joined text: it starts at `from` in that text and at `at` in
 * the HTML. A cut up to `cutUntil` goes to `cut`, ahead of the tags that open
 * there, so none of them is left alone at the end of a chunk.
 */
type SegmentType = { from: number; cutUntil: number; at: number; cut: number };

/** The text of nodes that follow each other, without the tags between them. */
type JoinedType = {
    /** How many marks the level had before these nodes. */
    markCount: number;
    nodes: { node: HtmlNodeType; rank: number }[];
    text: string;
    segments: SegmentType[];
};

/** The work of one level of nesting. It yields the level inside it that has to run before it goes on. */
type LevelType = Generator<LevelType, void>;

/** Elements whose content is not text of the page. */
const hiddenElements = new Set(["script", "style", "template"]);

/** Elements whose text is apart from the text beside it, though no space says so. */
const itemElements = new Set(["optgroup", "option"]);

/** Elements that stand in a line as one thing. */
const objectElements = new Set(["math", "svg", "textarea"]);

/** The rank of an inline node that follows another one, as a word has in `listAtoms`. */
const inlineRank = 1;

const voidElements = new Set([
    "area",
    "base",
    "br",
    "col",
    "embed",
    "hr",
    "img",
    "input",
    "link",
    "meta",
    "param",
    "source",
    "track",
    "wbr",
]);

/** Elements of SVG and MathML that hold HTML. */
const htmlIntegrationPoints = new Set([
    "foreignobject",
    "desc",
    "mi",
    "mn",
    "mo",
    "ms",
    "mtext",
]);

const blockElements = new Set([
    "address",
    "article",
    "aside",
    "blockquote",
    "body",
    "caption",
    "colgroup",
    "dd",
    "details",
    "dialog",
    "div",
    "dl",
    "dt",
    "fieldset",
    "figcaption",
    "figure",
    "footer",
    "form",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "head",
    "header",
    "hgroup",
    "hr",
    "html",
    "li",
    "main",
    "menu",
    "nav",
    "ol",
    "p",
    "pre",
    "search",
    "section",
    "summary",
    "table",
    "tbody",
    "td",
    "tfoot",
    "th",
    "thead",
    "tr",
    "ul",
]);

/** Named entities that are a space. */
const spaceEntities = new Set([
    "nbsp",
    "ensp",
    "emsp",
    "thinsp",
    "hairsp",
    "numsp",
    "puncsp",
    "Tab",
    "NewLine",
]);

/** Common named entities that end a word. */
const punctuationEntities = new Set([
    "amp",
    "lt",
    "gt",
    "quot",
    "ndash",
    "mdash",
    "hellip",
    "bull",
    "middot",
    "laquo",
    "raquo",
    "ldquo",
    "rdquo",
    "lsquo",
    "copy",
    "reg",
    "trade",
    "times",
]);

/** An entity. The names at the end are those HTML also reads without their semicolon, as in `&nbspor`. */
const entityPattern =
    /&(?:#\d+;?|#[xX][\da-fA-F]+;?|[a-zA-Z][\da-zA-Z]*;|(?:AElig|AMP|Aacute|Acirc|Agrave|Aring|Atilde|Auml|COPY|Ccedil|ETH|Eacute|Ecirc|Egrave|Euml|GT|Iacute|Icirc|Igrave|Iuml|LT|Ntilde|Oacute|Ocirc|Ograve|Oslash|Otilde|Ouml|QUOT|REG|THORN|Uacute|Ucirc|Ugrave|Uuml|Yacute|aacute|acirc|acute|aelig|agrave|amp|aring|atilde|auml|brvbar|ccedil|cedil|cent|copy|curren|deg|divide|eacute|ecirc|egrave|eth|euml|frac12|frac14|frac34|gt|iacute|icirc|iexcl|igrave|iquest|iuml|laquo|lt|macr|micro|middot|nbsp|not|ntilde|oacute|ocirc|ograve|ordf|ordm|oslash|otilde|ouml|para|plusmn|pound|quot|raquo|reg|sect|shy|sup1|sup2|sup3|szlig|thorn|times|uacute|ucirc|ugrave|uml|uuml|yacute|yen|yuml))/g;

/** Elements whose content is text up to their closing tag. The value says whether entities are read in it. */
const textElements = new Map([
    ["script", false],
    ["style", false],
    ["textarea", true],
    ["title", true],
]);

const cellElements = ["td", "th"];
const rowElements = /* @__PURE__ */ (() => [...cellElements, "tr"])();
const rowGroupElements = /* @__PURE__ */ (() => [
    ...rowElements,
    "tbody",
    "thead",
    "tfoot",
])();
/** The parts of a table before its rows, whose closing tags can be left out. */
const tableHeadings = ["caption", "colgroup"];

/** The open elements that the start of an element closes, for HTML that leaves out their closing tags. */
const closedByStart = /* @__PURE__ */ (() =>
    new Map([
        ["li", ["li"]],
        ["dt", ["dt", "dd"]],
        ["dd", ["dt", "dd"]],
        ["td", cellElements],
        ["th", cellElements],
        ["tr", [...rowElements, ...tableHeadings]],
        ["tbody", [...rowGroupElements, ...tableHeadings]],
        ["thead", [...rowGroupElements, ...tableHeadings]],
        ["tfoot", [...rowGroupElements, ...tableHeadings]],
        ["colgroup", tableHeadings],
        ["body", ["head"]],
        ["option", ["option"]],
        ["optgroup", ["option", "optgroup"]],
    ]))();

/**
 * Splits HTML into chunks of at most `maxTokens` tokens, in order.
 *
 * The call takes the HTML itself, which uses every default, or one arguments
 * object. A chunk is cut between block elements where it can, then as
 * `chunkText` cuts text, and never inside a tag or an entity. The text of a
 * line is read through its inline tags, so a tag such as `<em>` or `<a>` adds
 * no place to cut: `H<sub>2</sub>O` is one word. A `<br>` is a line break; an
 * image, a formula or an SVG drawing that fits is one thing, and `option`
 * elements are apart. A chunk cut inside elements is written with them opened
 * at its start and closed at its end, and that markup counts toward
 * `maxTokens`. A comment that does not fit becomes several comments, and a
 * CDATA section in SVG or MathML becomes several sections. The content of
 * `script`, `style` and such a section is text, not HTML. A `<` that starts no
 * tag is text, and a closing tag that HTML allows to be left out, `</head>`,
 * `</li>`, `</dt>`, `</dd>`, `</p>`, `</option>`, `</optgroup>`, `</caption>`,
 * `</colgroup>` or one of a table row, cell or section, can be missing. Where a
 * long row of tags or comments does not fit with the text beside it, that line
 * is cut between its elements instead.
 *
 * HTML that fits is one chunk, and an empty text or one of only whitespace
 * gives `[]`. With `overlapTokens` above 0, a chunk starts by repeating the
 * end of the chunk before it when both are in the same block element; the open
 * elements do not count toward `overlapTokens`. `start` and `end` mark the
 * content of the chunk in the input, without the markup that was added. The
 * input is not changed.
 *
 * @returns The chunks, in the order of the HTML.
 * @throws {@link RangeError} When `maxTokens` is not a positive integer.
 * @throws {@link RangeError} When `overlapTokens` is not a non-negative integer below `maxTokens`.
 * @throws {@link RangeError} When one character, with the indent of its line, or one tag does not fit with the open elements around it, such as an image with its data in `src`.
 * @throws {@link RangeError} The engine's own error, when `locale` is not a language tag it accepts and text has to be cut into sentences, words or characters.
 * @example
 * chunkHtml({ html: "<ul><li>One</li><li>Two</li></ul>", maxTokens: 21, overlapTokens: 0, countTokens: (text) => text.length }).map((chunk) => chunk.text) // ["<ul><li>One</li></ul>", "<ul><li>Two</li></ul>"]
 * @see {@link chunkText} Splits plain text, which has no tags.
 * @see {@link chunkMarkdown} Splits Markdown and keeps a fence whole when it fits.
 */
export function chunkHtml(input: string | ChunkHtmlArgumentsType): ChunkType[] {
    const { html, ...options } =
        typeof input === "string" ? { html: input } : input;
    const { maxTokens, overlapTokens, countTokens, locale } = readChunkOptions(
        "chunkHtml",
        options,
    );
    if (html.trim() === "") return [];

    const maskedHtml = maskEntities(html);
    const whole = createChunk(
        { start: 0, end: html.length },
        { before: "", after: "" },
    );
    if (whole.tokenCount <= maxTokens) return [whole];

    const chunks: ChunkType[] = [];
    // A list of the open levels in place of recursion, so deeply nested HTML
    // does not overflow the stack.
    const levels = [chunkNodes(parseHtml(html), { before: "", after: "" })];
    while (levels.length > 0) {
        const inner = levels.at(-1)!.next();
        if (inner.done) levels.pop();
        else levels.push(inner.value);
    }

    return chunks;

    /** Chunks the nodes of one element, with `wrapper` around every chunk. */
    function* chunkNodes(
        nodes: HtmlNodeType[],
        wrapper: WrapperType,
        // False below a text that could not be joined, so it is not read again.
        canJoin = true,
    ): LevelType {
        // In the order of `from`, for the inline elements of this level.
        const marks: MarkType[] = [];
        // The open elements alone are checked first, so a deep tree of
        // elements that can hold nothing is not walked to its end.
        if (countTokens(wrapper.before + wrapper.after) > maxTokens) {
            throwTooSmall();
        }

        const fits = (span: RangeType): boolean =>
            createChunk(span, wrapper, marks).tokenCount <= maxTokens;
        const overlapFits = (span: RangeType): boolean =>
            createChunk(span, { before: "", after: "" }).tokenCount <=
            overlapTokens;
        let run: AtomType[] = [];

        for (const unit of groupBlockUnits(nodes)) {
            const range = { start: unit[0]!.start, end: unit.at(-1)!.end };
            if (isBlank(range)) continue;
            if (fits(range)) {
                run.push({ ...range, rank: paragraphRank });
                continue;
            }

            let joined = createJoined(marks.length);
            for (const [index, node] of unit.entries()) {
                const rank = index === 0 ? paragraphRank : inlineRank;
                if (canJoin && joinNode(node, joined)) {
                    joined.nodes.push({ node, rank });
                    continue;
                }

                yield* addJoined(joined);
                joined = createJoined(marks.length);
                const inner = addNode(node, rank, canJoin);
                if (inner !== undefined) yield inner;
            }

            yield* addJoined(joined);
        }

        flushRun();

        /**
         * Adds the text of a node to `joined`, reading through the inline tags
         * in it. Returns `false`, and adds nothing, when the node or something
         * in it has to be chunked on its own.
         */
        function joinNode(node: HtmlNodeType, joined: JoinedType): boolean {
            const { length } = joined.text;
            const segmentCount = joined.segments.length;
            const markCount = marks.length;
            // Where the tags that open before the next text start.
            let openingStart: number | undefined;
            const steps = [{ node, around: wrapper, isLeaving: false }];

            while (steps.length > 0) {
                const { node: current, around, isLeaving } = steps.pop()!;
                if (isLeaving) {
                    marks.push({
                        from: current.closeStart + 1,
                        wrapper: around,
                    });
                    openingStart = undefined;
                    continue;
                }

                const role = readRole(current);
                if (role === "alone") {
                    joined.text = joined.text.slice(0, length);
                    joined.segments.length = segmentCount;
                    marks.length = markCount;

                    return false;
                }
                if (role === "tags") {
                    openingStart ??= current.start;
                    const inner = {
                        before:
                            around.before +
                            html.slice(current.start, current.openEnd),
                        after: `</${readSourceName(current)}>${around.after}`,
                    };
                    marks.push({ from: current.openEnd, wrapper: inner });
                    steps.push({ node: current, around, isLeaving: true });
                    for (let i = current.children.length - 1; i >= 0; i -= 1) {
                        steps.push({
                            node: current.children[i]!,
                            around: inner,
                            isLeaving: false,
                        });
                    }

                    continue;
                }
                if (role !== "nothing") {
                    const source = current.kind === "text" ? maskedHtml : html;
                    const added =
                        role === "text"
                            ? source.slice(current.start, current.end)
                            : role === "break"
                              ? "\n"
                              : "\uFFFC";
                    const from = joined.text.length;
                    // Whitespace right after an opening tag goes with it.
                    const blankLength =
                        openingStart === undefined
                            ? 0
                            : added.length - added.trimStart().length;
                    joined.segments.push({
                        from,
                        cutUntil: from + blankLength,
                        at: current.start,
                        cut: openingStart ?? current.start,
                    });
                    joined.text += added;
                }

                openingStart = undefined;
            }

            return true;
        }

        /** How a node counts in the text of the line it is in. */
        function readRole(
            node: HtmlNodeType,
        ): "text" | "break" | "object" | "tags" | "nothing" | "alone" {
            const { kind, name } = node;
            if (kind === "text" || kind === "raw-text") return "text";
            if (
                kind === "cdata" ||
                blockElements.has(name) ||
                itemElements.has(name)
            ) {
                return "alone";
            }
            // Markup no reader sees. One that takes much of a chunk is left to
            // be cut apart from the text.
            if (
                kind === "comment" ||
                name === "" ||
                name === "wbr" ||
                hiddenElements.has(name)
            ) {
                const tokenCount = countTokens(
                    html.slice(node.start, node.end),
                );

                return tokenCount <= maxTokens / 2 ? "nothing" : "alone";
            }
            if (kind === "tag" || objectElements.has(name)) {
                if (!fits(node)) return "alone";

                return name === "br" ? "break" : "object";
            }

            return node.holdsBlock || node.holdsForeign ? "alone" : "tags";
        }

        /**
         * Adds the atoms of a joined text to the run. A piece of it can be too
         * big with the markup between its characters, such as a long row of
         * comments; its nodes are then added one by one.
         */
        function* addJoined(joined: JoinedType): LevelType {
            const { nodes: parts, text, segments } = joined;
            if (parts.length === 0) return;
            const start = parts[0]!.node.start;
            const end = parts.at(-1)!.node.end;
            const toHtml = (index: number): number => {
                if (index === 0) return start;
                if (index === text.length) return end;
                const count = findLastFit(
                    0,
                    segments.length,
                    (candidate) => segments[candidate - 1]!.from <= index,
                );
                const segment = segments[count - 1]!;

                return index <= segment.cutUntil
                    ? segment.cut
                    : segment.at + index - segment.from;
            };
            const toRange = (range: RangeType): RangeType => ({
                start: toHtml(range.start),
                end: toHtml(range.end),
            });
            // A text of only tags and comments has no place to cut.
            const atoms =
                text.trim() === ""
                    ? undefined
                    : findAtoms({
                          text,
                          range: { start: 0, end: text.length },
                          rank: parts[0]!.rank,
                          fits: (range) => fits(toRange(range)),
                          locale,
                      });
            if (atoms !== undefined) {
                for (const atom of atoms) {
                    run.push({ ...toRange(atom), rank: atom.rank });
                }

                return;
            }

            marks.length = joined.markCount;
            for (const { node, rank } of parts) {
                const inner = addNode(node, rank, false);
                if (inner !== undefined) yield inner;
            }
        }

        /** Adds one node to the run, or returns the level that chunks it on its own when it does not fit. */
        function addNode(
            node: HtmlNodeType,
            rank: number,
            canJoin: boolean,
        ): LevelType | undefined {
            if (isBlank(node)) return undefined;
            if (node.kind === "text" || node.kind === "raw-text") {
                let indent = "";
                const atoms = findAtoms({
                    text: node.kind === "text" ? maskedHtml : html,
                    range: node,
                    rank,
                    fits,
                    locale,
                    onUnfit: (piece) => {
                        indent = describeIndent(html, piece);
                    },
                });
                for (const atom of atoms ?? throwTooSmall(indent)) {
                    run.push(atom);
                }

                return undefined;
            }
            if (fits(node)) {
                run.push({ start: node.start, end: node.end, rank });
                return undefined;
            }

            const content = {
                start: node.openEnd,
                end: node.closeStart,
            };
            if (node.kind === "tag" || isBlank(content)) throwTooSmall();
            flushRun();

            if (node.kind === "element") {
                return chunkNodes(
                    node.children,
                    {
                        before:
                            wrapper.before +
                            html.slice(node.start, node.openEnd),
                        after: `</${readSourceName(node)}>${wrapper.after}`,
                    },
                    canJoin,
                );
            }

            const [opening, closing] =
                node.kind === "comment"
                    ? ["<!-- ", " -->"]
                    : ["<![CDATA[", "]]>"];

            return chunkNodes([createNode({ ...content, kind: "raw-text" })], {
                before: wrapper.before + opening,
                after: closing + wrapper.after,
            });
        }

        /** Packs the atoms collected so far into chunks. */
        function flushRun(): void {
            const spans = packAtoms({
                atoms: run,
                fits,
                ...(overlapTokens > 0 ? { overlapFits } : {}),
            });
            for (const span of spans) {
                chunks.push(createChunk(span, wrapper, marks));
            }

            run = [];
        }
    }

    /** A joined text with nothing in it. */
    function createJoined(markCount: number): JoinedType {
        return { markCount, nodes: [], text: "", segments: [] };
    }

    /**
     * Makes the chunk of a span, trimmed, with `wrapper` around it, and inside
     * that the inline elements `marks` says are open at its two ends.
     */
    function createChunk(
        span: RangeType,
        wrapper: WrapperType,
        marks: MarkType[] = [],
    ): ChunkType {
        const { start, end } = trimRange(html, span);
        const wrapperAt = (position: number): WrapperType => {
            const count = findLastFit(
                0,
                marks.length,
                (candidate) => marks[candidate - 1]!.from <= position,
            );

            return marks[count - 1]?.wrapper ?? wrapper;
        };
        const text =
            wrapperAt(start).before +
            html.slice(start, end) +
            wrapperAt(end).after;

        return { text, start, end, tokenCount: countTokens(text) };
    }

    /** The name of an element as the HTML spells it. */
    function readSourceName({ start, name }: HtmlNodeType): string {
        return html.slice(start + 1, start + 1 + name.length);
    }

    /** Tells whether a span holds only whitespace. */
    function isBlank({ start, end }: RangeType): boolean {
        return html.slice(start, end).trim() === "";
    }

    /** Throws the error for content that fits in no chunk. */
    function throwTooSmall(indent = ""): never {
        throw new RangeError(
            `chunkHtml: maxTokens must be at least the token count of one character or one tag with the open elements around it${indent}, received ${maxTokens}`,
        );
    }
}

/**
 * Replaces every entity with one character and combining marks of the same
 * length. That is one character for a segmenter, so no cut lands inside an
 * entity, and every index stays the same. A space entity becomes a space, so
 * that words and sentences end where a reader sees them end.
 */
function maskEntities(html: string): string {
    return html.replace(
        entityPattern,
        (entity) =>
            readEntityClass(entity) + "\u0301".repeat(entity.length - 1),
    );
}

/** A character that a segmenter treats as it would treat `entity`. */
function readEntityClass(entity: string): string {
    const name = entity.slice(1).replace(";", "");
    if (name.startsWith("#")) {
        const code = /^#x/i.test(name)
            ? Number.parseInt(name.slice(2), 16)
            : Number(name.slice(1));
        const character = code <= 0x10ffff ? String.fromCodePoint(code) : "a";
        // A line break is a space in HTML, and marks do not join to one.
        if (/\s/.test(character)) return " ";

        return /^[\p{P}\p{S}]$/u.test(character) && character.length === 1
            ? character
            : "a";
    }
    if (spaceEntities.has(name)) return " ";
    if (name === "apos" || name === "rsquo") return "'";

    return punctuationEntities.has(name.toLowerCase()) ? "," : "a";
}

/** Parses HTML into a tree with one scan. */
function parseHtml(html: string): HtmlNodeType[] {
    const root = createNode({ kind: "element", start: 0, end: html.length });
    const open = [root];
    // How many elements of each name are open, so that a closing tag that
    // closes nothing costs no search.
    const openCounts = new Map<string, number>();
    let index = 0;

    while (index < html.length) {
        index = readNode(index);
    }

    closeFrom(1, html.length);

    return root.children;

    /** Adds the node that starts at `start` and returns where it ends. */
    function readNode(start: number): number {
        if (html.startsWith("<!--", start)) {
            // From `start + 2`, because `<!-->` is a whole comment.
            const close = html.indexOf("-->", start + 2);
            const closeStart = close === -1 ? html.length : close;
            const end = Math.min(closeStart + 3, html.length);
            append({
                kind: "comment",
                start,
                end,
                openEnd: Math.min(start + 4, closeStart),
                closeStart,
            });

            return end;
        }

        // Only SVG and MathML have CDATA sections.
        if (open.at(-1)!.holdsForeign && html.startsWith("<![CDATA[", start)) {
            const close = html.indexOf("]]>", start + 9);
            const closeStart = close === -1 ? html.length : close;
            const end = Math.min(closeStart + 3, html.length);
            append({
                kind: "cdata",
                start,
                end,
                openEnd: start + 9,
                closeStart,
            });

            return end;
        }

        const markup = /[!?/a-z]/i.test(html[start + 1] ?? "");
        const tag =
            html[start] === "<" && markup ? readTag(html, start) : undefined;
        if (tag === undefined) {
            // Text, or a tag without its `>`, which nothing after it can be.
            const next =
                html[start] === "<" && markup
                    ? -1
                    : html.indexOf("<", start + 1);
            const end = next === -1 ? html.length : next;
            append({ kind: "text", start, end });

            return end;
        }

        const { name, end } = tag;
        if (tag.kind === "close") {
            if (openCounts.get(name)) {
                let position = open.length - 1;
                while (open[position]!.name !== name) position -= 1;
                closeFrom(position, start, end);
            } else {
                append({ kind: "tag", start, end });
            }

            return end;
        }

        // HTML ignores the `/` of a tag such as `<div/>`; SVG and MathML do not.
        const isForeign =
            name === "svg" || name === "math" || open.at(-1)!.holdsForeign;
        // Before the void elements, because `<hr>` closes an open `<p>`.
        closeImplied(name, start);
        if (
            tag.kind === "declaration" ||
            (tag.kind === "self-closing" && isForeign) ||
            voidElements.has(name)
        ) {
            append({ kind: "tag", start, end, name });

            return end;
        }

        if (blockElements.has(name)) open.at(-1)!.holdsBlock = true;
        const node = append({
            kind: "element",
            start,
            end,
            name,
            holdsForeign: isForeign && !htmlIntegrationPoints.has(name),
        });
        const readsEntities = textElements.get(name);
        if (readsEntities === undefined) {
            open.push(node);
            openCounts.set(name, (openCounts.get(name) ?? 0) + 1);

            return end;
        }

        const close = new RegExp(`</${name}\\s*>`, "i").exec(html.slice(end));
        const contentEnd = close === null ? html.length : end + close.index;
        node.children.push(
            createNode({
                kind: readsEntities ? "text" : "raw-text",
                start: end,
                end: contentEnd,
            }),
        );
        node.closeStart = contentEnd;
        node.end = contentEnd + (close?.[0].length ?? 0);

        return node.end;
    }

    /** Adds a node to the innermost open element. */
    function append(
        fields: Partial<HtmlNodeType> &
            RangeType & { kind: HtmlNodeType["kind"] },
    ): HtmlNodeType {
        const node = createNode(fields);
        open.at(-1)!.children.push(node);

        return node;
    }

    /** Closes the open elements that the start of a `name` element closes. */
    function closeImplied(name: string, start: number): void {
        if (open.at(-1)!.name === "p" && blockElements.has(name)) {
            closeFrom(open.length - 1, start);
        }

        while (closedByStart.get(name)?.includes(open.at(-1)!.name) === true) {
            closeFrom(open.length - 1, start);
        }
    }

    /** Closes the open element at `position` and every element inside it. Its own closing tag, if it has one, ends at `end`. */
    function closeFrom(position: number, start: number, end = start): void {
        const closed = open.splice(position);
        for (let index = closed.length - 1; index >= 0; index -= 1) {
            const node = closed[index]!;
            openCounts.set(node.name, openCounts.get(node.name)! - 1);
            node.closeStart = start;
            node.end = index === 0 ? end : start;
            const parent = closed[index - 1] ?? open.at(-1)!;
            parent.holdsBlock ||=
                node.holdsBlock || blockElements.has(node.name);
        }
    }
}

/** Groups sibling nodes into units: a block element, or a run of other nodes. */
function groupBlockUnits(nodes: HtmlNodeType[]): HtmlNodeType[][] {
    const units: HtmlNodeType[][] = [];
    let inline: HtmlNodeType[] | undefined;
    for (const node of nodes) {
        if (blockElements.has(node.name)) {
            units.push([node]);
            inline = undefined;
        } else if (inline === undefined) {
            inline = [node];
            units.push(inline);
        } else {
            inline.push(node);
        }
    }

    return units;
}

/** Makes a node, with no name, content or children unless they are given. */
function createNode(
    fields: Partial<HtmlNodeType> & RangeType & { kind: HtmlNodeType["kind"] },
): HtmlNodeType {
    return {
        name: "",
        openEnd: fields.end,
        closeStart: fields.end,
        holdsForeign: false,
        holdsBlock: false,
        children: [],
        ...fields,
    };
}

/** Reads the tag or the declaration that starts at `start`. A `>` inside a quoted attribute does not end it. */
function readTag(
    html: string,
    start: number,
):
    | {
          kind: "open" | "close" | "self-closing" | "declaration";
          name: string;
          end: number;
      }
    | undefined {
    const second = html[start + 1]!;
    const isClose = second === "/";
    if (
        second === "!" ||
        second === "?" ||
        (isClose && !/[a-z]/i.test(html[start + 2] ?? ""))
    ) {
        const close = html.indexOf(">", start);

        return close === -1
            ? undefined
            : { kind: "declaration", name: "", end: close + 1 };
    }

    let index = start + (isClose ? 2 : 1);
    const nameStart = index;
    while (index < html.length && !/[\s/>]/.test(html[index]!)) index += 1;
    const name = html.slice(nameStart, index).toLowerCase();

    let quote: string | undefined;
    // A quote opens a value only right after `=`. In `title=it's` it is a
    // character of an unquoted value.
    let isValueNext = false;
    let isUnquoted = false;
    for (; index < html.length; index += 1) {
        const character = html[index]!;
        if (quote !== undefined) {
            if (character === quote) quote = undefined;
        } else if (character !== ">") {
            if (/\s/.test(character)) {
                isUnquoted = false;
            } else if (isValueNext) {
                isValueNext = false;
                if (character === '"' || character === "'") quote = character;
                else isUnquoted = true;
            } else if (character === "=" && !isUnquoted) {
                isValueNext = true;
            }
        } else {
            // The `/` of an unquoted value, as in `<a href=x/>`, closes nothing.
            const isSelfClosing =
                html[index - 1] === "/" &&
                (index - 1 === nameStart + name.length ||
                    /[\s"']/.test(html[index - 2]!));

            return {
                kind: isClose
                    ? "close"
                    : isSelfClosing
                      ? "self-closing"
                      : "open",
                name,
                end: index + 1,
            };
        }
    }

    return undefined;
}
