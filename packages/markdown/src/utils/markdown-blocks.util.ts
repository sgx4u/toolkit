import { splitLines } from "@sgx4u/string";
import {
    expandMarkdownTabs,
    findTomlFrontMatterEnd,
    findYamlFrontMatterEnd,
    ruleExpression,
} from "./markdown-block.util.js";
import {
    createLinkTargetState,
    readLinkDefinition,
} from "./link-target.util.js";
import type { LinkDefinitionType } from "./link-target.util.js";
import { tagExpression } from "./inline-tokens.util.js";
import { findLineOffsets, findPosition } from "./markdown-source.util.js";
import type { PositionType } from "./markdown-source.util.js";
import type { TextTableAlignType } from "@sgx4u/string";

/** Quotes and lists nested deeper than this are read as plain text. */
const maximumDepth = 50;

/**
 * The most cells the tables of a document may fill in for short rows, so wide
 * headers over many short rows cannot use up the memory.
 */
const maximumFilledCells = 500_000;

const atxExpression = /^(#{1,6})(?: |$)/;
const setextExpression = /^(?:=+|-+)[ \t]*$/;
const fenceExpression = /^(`{3,}(?=[^`]*$)|~{3,})/;
const itemExpression = /^([-+*]|\d{1,9}[.)])(?= |$)/;
const delimiterCellExpression = /^:?-+:?$/;

/** The start of an HTML block that ends at a blank line. */
const htmlBlockExpression =
    /^<\/?(?:address|article|aside|base|basefont|blockquote|body|caption|center|col|colgroup|dd|details|dialog|dir|div|dl|dt|fieldset|figcaption|figure|footer|form|frame|frameset|h1|h2|h3|h4|h5|h6|head|header|hr|html|iframe|legend|li|link|main|menu|menuitem|nav|noframes|ol|optgroup|option|p|param|search|section|summary|table|tbody|td|tfoot|th|thead|title|tr|track|ul)(?:\s|\/?>|$)/i;

/**
 * The start of each HTML block that ends at its own marker, and the test
 * for the line that ends it. CommonMark ends a comment block at `-->`.
 */
const htmlMarkers: readonly (readonly [RegExp, HtmlBlockEndType])[] = [
    [
        /^<(?:script|pre|style|textarea)(?:\s|>|$)/i,
        (line) => /<\/(?:script|pre|style|textarea)>/i.test(line),
    ],
    [/^<!--/, (line) => line.includes("-->")],
    [/^<\?/, (line) => line.includes("?>")],
    [/^<![a-z]/i, (line) => line.includes(">")],
    [/^<!\[CDATA\[/, (line) => line.includes("]]>")],
];

/** Whether a line ends the HTML block it is in. */
type HtmlBlockEndType = (line: string) => boolean;

/** The part of one line of the document that belongs to a block. */
export type MarkdownSegmentType = {
    /** The line of the document, from 0. */
    row: number;
    /** Where `text` starts in the line, with its tabs widened. */
    column: number;
    text: string;
};

/** Where a block stands. */
type BlockPlaceType = {
    /** How many quotes the block is in. */
    quoteDepth: number;
    /**
     * Which quote the block is in: the row after the one where its outermost
     * quote starts, or 0 when it is in none.
     */
    quote: number;
    /** Whether an empty line comes before it. */
    isAfterBlank: boolean;
    /** The list items it is in, the outermost first. */
    items: readonly MarkdownItemType[];
};

/** A list item around a block. */
export type MarkdownItemType = {
    /** The bullet or number as written, such as `-` or `2.`. */
    marker: string;
    /** Whether the block is the first of the item. */
    isFirst: boolean;
};

/** What a block holds. */
type BlockContentType =
    | { kind: "paragraph"; segments: MarkdownSegmentType[] }
    | { kind: "heading"; level: number; segments: MarkdownSegmentType[] }
    | {
          kind: "table";
          header: MarkdownSegmentType[];
          /** Each row has at most as many cells as the header. */
          rows: MarkdownSegmentType[][];
          align: TextTableAlignType[];
          /** `align`, with `undefined` for a column that names none. */
          markedAlign: (TextTableAlignType | undefined)[];
      }
    | { kind: "fence"; info: string; segments: MarkdownSegmentType[] }
    | { kind: "indented"; segments: MarkdownSegmentType[] }
    | { kind: "html"; segments: MarkdownSegmentType[] };

/**
 * One block of a document. A heading and a paragraph hold their lines of
 * text, a table its cells, and code and HTML their lines as written.
 */
export type MarkdownBlockType = BlockPlaceType & BlockContentType;

/** A list, with the items of one bullet or delimiter. */
export type MarkdownListNodeType = {
    kind: "list";
    /** The bullet, or the `.` or `)` after the numbers. */
    mark: string;
    /** The first number of an ordered list, or `undefined` for bullets. */
    start: number | undefined;
    /** Whether an empty line parts its items or the blocks of one. */
    isLoose: boolean;
    children: MarkdownItemNodeType[];
};

/** An item of a list, which may hold nothing. */
export type MarkdownItemNodeType = {
    kind: "item";
    children: MarkdownNodeType[];
};

/** A block of the document as it nests in quotes, lists and items. */
export type MarkdownNodeType =
    | MarkdownBlockType
    | MarkdownListNodeType
    | { kind: "quote"; children: MarkdownNodeType[] }
    | { kind: "rule" };

/** A link definition of the document, placed by row and column. */
type PlacedDefinitionType = Omit<
    LinkDefinitionType,
    "start" | "end" | "next"
> & {
    start: PositionType;
    end: PositionType;
};

/** What a walk over the blocks of a document finds. */
export type MarkdownBlocksType = {
    /** The blocks in document order. A paragraph may be left without lines. */
    blocks: MarkdownBlockType[];
    /**
     * The same blocks as they nest, with the quotes, lists, items and rules.
     */
    tree: MarkdownNodeType[];
    /** The link definitions, placed by row and column. */
    definitions: PlacedDefinitionType[];
    /** The lines of the document, with their tabs widened. */
    lines: string[];
    /**
     * The rows where a block that is in no other starts, in order. A list is
     * one block, and so are front matter and a line of link definitions.
     */
    starts: number[];
    /**
     * The code fence that is still open where the document ends: its opening
     * run, where that run starts, and the lines of code in it.
     */
    openFence?: {
        marker: string;
        row: number;
        column: number;
        segments: MarkdownSegmentType[];
    };
};

/** An open quote or list item. */
type ContainerType =
    | {
          kind: "quote";
          quote: number;
          node: { kind: "quote"; children: MarkdownNodeType[] };
      }
    | {
          kind: "item";
          node: MarkdownItemNodeType;
          list: MarkdownListNodeType;
          width: number;
          hasContent: boolean;
          marker: string;
          /** Whether a block was added in it. */
          isUsed: boolean;
      };

/** The open block that the next line may continue. */
type LeafType =
    | { kind: "paragraph"; block: MarkdownBlockType & { kind: "paragraph" } }
    | {
          kind: "fence";
          block: MarkdownBlockType & { kind: "fence" };
          marker: string;
          indent: number;
          /** Where the opening run starts. */
          start: { row: number; column: number };
      }
    | { kind: "indented"; block: MarkdownBlockType & { kind: "indented" } }
    | {
          kind: "html";
          block: MarkdownBlockType & { kind: "html" };
          end: HtmlBlockEndType;
      }
    | { kind: "table"; block: MarkdownBlockType & { kind: "table" } };

type ReaderType = {
    found: MarkdownBlocksType;
    written: readonly string[];
    containers: ContainerType[];
    leaf: LeafType | undefined;
    isAfterBlank: boolean;
    /** The mark of the list that the last of `starts` opened. */
    listMark: string;
    /**
     * When an empty line came after the last block: how many of the open
     * quotes and items reach to the innermost quote it is in.
     */
    blankReach: number | undefined;
    /** The cells filled in for the short rows of all tables so far. */
    filledCells: number;
};

/** One line as it is read: its number, its text and how far it is read. */
type LineType = {
    row: number;
    text: string;
    /** Where the content of the open quotes and items starts. */
    position: number;
    /** How many of the open quotes and items the line continues. */
    matched: number;
    /** Whether the line opens a quote or an item. */
    isOpening: boolean;
};

/**
 * The blocks of a document as CommonMark and GitHub read them: paragraphs,
 * headings, tables, code and HTML, also in quotes and list items, and the
 * link definitions. YAML or TOML front matter at the start is left out.
 *
 * @example
 * readMarkdownBlocks("> # A").blocks[0]?.kind // "heading"
 */
export function readMarkdownBlocks(markdown: string): MarkdownBlocksType {
    const written = splitLines(markdown.replace(/^\uFEFF/, ""));
    if (written.at(-1) === "") written.pop();
    const lines = written.map(expandMarkdownTabs);
    const reader: ReaderType = {
        found: { blocks: [], tree: [], definitions: [], lines, starts: [] },
        written,
        containers: [],
        leaf: undefined,
        isAfterBlank: false,
        listMark: "",
        blankReach: undefined,
        filledCells: 0,
    };
    const start =
        findYamlFrontMatterEnd(lines) || findTomlFrontMatterEnd(lines);
    if (start > 0) reader.found.starts.push(0);
    for (let row = start; row < lines.length; row += 1) {
        readLine(reader, row, lines[row]!);
    }

    const { leaf } = reader;
    if (leaf?.kind === "fence") {
        const { marker, start, block } = leaf;
        const { segments } = block;
        reader.found.openFence = { marker, ...start, segments };
    }

    closeLeaf(reader);

    return reader.found;
}

/** Adds one line to the open blocks, or starts the blocks it opens. */
function readLine(reader: ReaderType, row: number, text: string): void {
    const line = matchContainers(reader, row, text);
    const isAllMatched = line.matched === reader.containers.length;
    if (isAllMatched && continueLeaf(reader, line)) return;

    if (startBlock(reader, line)) return;

    const spaces = countSpaces(text, line.position);
    const column = line.position + spaces;
    const segment = { row, column, text: text.slice(column) };
    if (segment.text === "") {
        closeContainers(reader, line.matched);
        // A line that only opens a quote or an item is not empty.
        if (!line.isOpening) {
            reader.isAfterBlank = true;
            noteBlank(reader);
        }
    } else if (reader.leaf?.kind === "paragraph") {
        // A line without the marks of its quote or item still continues it.
        reader.leaf.block.segments.push(segment);
    } else {
        closeContainers(reader, line.matched);
        markStart(reader, row);
        if (spaces >= 4) {
            const block = addBlock(reader, {
                kind: "indented",
                segments: [readSource(reader, row, line.position + 4)],
            });
            reader.leaf = { kind: "indented", block };
        } else {
            const block = addBlock(reader, {
                kind: "paragraph",
                segments: [segment],
            });
            reader.leaf = { kind: "paragraph", block };
        }
    }
}

/** How far a line continues the open quotes and list items. */
function matchContainers(
    reader: ReaderType,
    row: number,
    text: string,
): LineType {
    let position = 0;
    let matched = 0;
    // Where the next character that is not a space is.
    let next = countSpaces(text, 0);
    for (const container of reader.containers) {
        if (next < position) next = position + countSpaces(text, position);
        const spaces = next - position;
        const isBlank = next === text.length;
        if (container.kind === "quote") {
            if (spaces > 3 || text.charAt(next) !== ">") break;
            position = next + 1;
            if (text.charAt(position) === " ") position += 1;
        } else if (isBlank) {
            // An item that is still empty ends at an empty line.
            if (!container.hasContent) break;
            // Spaces past the item's indent stay, as code keeps them.
            position = Math.min(position + container.width, text.length);
        } else {
            if (spaces < container.width) break;
            position += container.width;
            container.hasContent = true;
        }

        matched += 1;
    }

    return { row, text, position, matched, isOpening: false };
}

/**
 * Gives the line to the open code, HTML block or table, and returns whether
 * it took it.
 */
function continueLeaf(reader: ReaderType, line: LineType): boolean {
    const { leaf } = reader;
    if (leaf === undefined || leaf.kind === "paragraph") return false;
    const { row, text, position } = line;
    const spaces = countSpaces(text, position);
    const rest = text.slice(position + spaces);
    if (leaf.kind === "fence") {
        const close = spaces < 4 ? fenceExpression.exec(rest)?.[1] : undefined;
        if (close?.startsWith(leaf.marker) && rest.trim() === close) {
            reader.leaf = undefined;
        } else {
            const column = position + Math.min(spaces, leaf.indent);
            leaf.block.segments.push(readSource(reader, row, column));
        }

        return true;
    }
    if (leaf.kind === "indented" && (spaces >= 4 || rest === "")) {
        const column = position + Math.min(spaces, 4);
        leaf.block.segments.push(readSource(reader, row, column));

        return true;
    }
    if (leaf.kind === "html" && (rest !== "" || !leaf.end(rest))) {
        leaf.block.segments.push(readSource(reader, row, position));
        if (leaf.end(rest)) reader.leaf = undefined;

        return true;
    }
    if (leaf.kind === "table" && !isTableEnd(rest, spaces)) {
        const column = position + spaces;
        const cells = splitTableRow({ row, column, text: rest });
        const width = leaf.block.header.length;
        const filled = Math.max(0, width - cells.length);
        if (reader.filledCells + filled <= maximumFilledCells) {
            reader.filledCells += filled;
            leaf.block.rows.push(cells.slice(0, width));

            return true;
        }
    }

    closeLeaf(reader);

    return false;
}

/**
 * Opens the quotes and list items the line starts, and the heading, code,
 * HTML block or table after them. Returns whether the line is used up.
 */
function startBlock(reader: ReaderType, line: LineType): boolean {
    const { row, text } = line;
    for (;;) {
        const spaces = countSpaces(text, line.position);
        const column = line.position + spaces;
        if (spaces >= 4 || column === text.length) return false;
        const rest = text.slice(column);
        const { leaf } = reader;
        const isParagraph = leaf?.kind === "paragraph";
        const isInterrupting =
            isParagraph && line.matched === reader.containers.length;
        const canNest = reader.containers.length < maximumDepth;

        if (rest.startsWith(">") && canNest) {
            openQuote(reader, line);
            line.position = column + 1;
            if (text.charAt(line.position) === " ") line.position += 1;
            continue;
        }

        const atx = atxExpression.exec(rest)?.[1];
        if (atx !== undefined) {
            closeContainers(reader, line.matched);
            markStart(reader, row);
            addBlock(reader, {
                kind: "heading",
                level: atx.length,
                segments: [readHeadingText(row, column + atx.length, rest)],
            });

            return true;
        }

        const fence = fenceExpression.exec(rest)?.[1];
        if (fence !== undefined) {
            closeContainers(reader, line.matched);
            markStart(reader, row);
            const info = rest.slice(fence.length).trim();
            const block = addBlock(reader, {
                kind: "fence",
                info,
                segments: [],
            });
            reader.leaf = {
                kind: "fence",
                block,
                marker: fence,
                indent: spaces,
                start: { row, column },
            };

            return true;
        }

        const end = findHtmlEnd(rest, isParagraph);
        if (end !== undefined) {
            closeContainers(reader, line.matched);
            markStart(reader, row);
            const block = addBlock(reader, {
                kind: "html",
                segments: [readSource(reader, row, line.position)],
            });
            if (!end(rest)) reader.leaf = { kind: "html", block, end };

            return true;
        }
        if (isInterrupting) {
            if (setextExpression.test(rest) && closeAsHeading(reader, rest)) {
                return true;
            }

            const header = leaf.block.segments.at(-1);
            // As on GitHub, a line such as `- |` starts a list instead.
            if (
                header !== undefined &&
                !rest.startsWith("- ") &&
                isTableStart(header.text, rest)
            ) {
                openTable(reader, header, rest);

                return true;
            }
        }
        if (ruleExpression.test(rest)) {
            closeContainers(reader, line.matched);
            markStart(reader, row);
            addNode(reader, { kind: "rule" });

            return true;
        }
        if (!canNest || !openItem(reader, line, isInterrupting)) return false;
    }
}

/** Opens the quote that the line starts. */
function openQuote(reader: ReaderType, line: LineType): void {
    openContainer(reader, line);
    const node = { kind: "quote" as const, children: [] };
    addNode(reader, node);
    pushContainer(reader, line, { kind: "quote", quote: line.row + 1, node });
}

/**
 * The text of a `#` heading whose marks end at `column`, without the `#`
 * marks that close it.
 */
function readHeadingText(
    row: number,
    column: number,
    rest: string,
): MarkdownSegmentType {
    const content = rest.slice(rest.indexOf(" ") + 1 || rest.length);
    let end = content.length;
    // Only a space or a tab stands around the closing marks, and no other
    // white space such as U+00A0.
    while (/[ \t]/.test(content.charAt(end - 1))) end -= 1;
    while (content.charAt(end - 1) === "#") end -= 1;
    const isClosed = end === 0 || /[ \t]/.test(content.charAt(end - 1));

    return {
        row,
        column: column + 1 + content.length - content.trimStart().length,
        text: (isClosed ? content.slice(0, end) : content).trim(),
    };
}

/**
 * The test for the line that ends the HTML block that `text` starts, or
 * `undefined` when it starts none. A tag of any other name cannot end a
 * paragraph.
 */
function findHtmlEnd(
    text: string,
    isParagraphOpen: boolean,
): HtmlBlockEndType | undefined {
    if (!text.startsWith("<")) return undefined;
    const marker = htmlMarkers.find(([start]) => start.test(text));
    if (marker !== undefined) return marker[1];

    const isBlock =
        htmlBlockExpression.test(text) || (!isParagraphOpen && isTagLine(text));

    return isBlock ? (line) => line.trim() === "" : undefined;
}

/**
 * Turns the open paragraph into the heading that `underline` makes of it.
 * A paragraph of link definitions only has nothing to turn.
 */
function closeAsHeading(reader: ReaderType, underline: string): boolean {
    const { leaf } = reader;
    if (leaf?.kind !== "paragraph") return false;
    takeDefinitions(reader, leaf.block);
    if (leaf.block.segments.length === 0) return false;
    Object.assign(leaf.block, {
        kind: "heading",
        level: underline.startsWith("=") ? 1 : 2,
    });
    reader.leaf = undefined;

    return true;
}

/** Whether a header row and the line under it start a table. */
function isTableStart(header: string, delimiter: string): boolean {
    if (!/^[|:-][-|: \t]*$/.test(delimiter)) return false;
    const blank = { row: 0, column: 0 };
    const cells = splitTableRow({ ...blank, text: delimiter });

    return (
        cells.every((cell) => delimiterCellExpression.test(cell.text)) &&
        cells.length === splitTableRow({ ...blank, text: header }).length
    );
}

/** Opens a table whose header is the last line of the open paragraph. */
function openTable(
    reader: ReaderType,
    header: MarkdownSegmentType,
    delimiter: string,
): void {
    const paragraph = reader.leaf!.block as MarkdownBlockType & {
        kind: "paragraph";
    };
    paragraph.segments.pop();
    if (paragraph.segments.length === 0) {
        reader.isAfterBlank = paragraph.isAfterBlank;
    }

    closeLeaf(reader);
    const { items } = paragraph;
    markStart(reader, header.row);
    const markedAlign = splitTableRow({
        row: 0,
        column: 0,
        text: delimiter,
    }).map(({ text }) => readAlign(text));
    const block = addBlock(reader, {
        kind: "table",
        header: splitTableRow(header),
        rows: [],
        align: markedAlign.map((align) => align ?? "left"),
        markedAlign,
    });
    // A paragraph that was only the header gives the table its place.
    if (paragraph.segments.length === 0) block.items = items;
    reader.leaf = { kind: "table", block };
}

/** Adds a node where the reader is at, and notes a list that turns loose. */
function addNode(reader: ReaderType, node: MarkdownNodeType): void {
    const parent = reader.containers.at(-1);
    const children = readChildren(reader);
    if (
        parent?.kind === "item" &&
        children.length > 0 &&
        isAfterEmptyLine(reader)
    ) {
        parent.list.isLoose = true;
    }

    children.push(node);
    reader.blankReach = undefined;
}

/** Opens the list item that the line starts, and returns whether it did. */
function openItem(
    reader: ReaderType,
    line: LineType,
    isInterrupting: boolean,
): boolean {
    const { text, position } = line;
    const spaces = countSpaces(text, position);
    const marker = itemExpression.exec(text.slice(position + spaces))?.[1];
    if (marker === undefined) return false;
    const after = position + spaces + marker.length;
    const gap = countSpaces(text, after);
    const isEmpty = after + gap === text.length;
    // In a paragraph, only an item with text that is a bullet or number 1
    // starts a list.
    const number = Number.parseInt(marker, 10);
    if (
        isInterrupting &&
        (isEmpty || (!Number.isNaN(number) && number !== 1))
    ) {
        return false;
    }

    const content = isEmpty || gap > 4 ? 1 : gap;
    openContainer(reader, line, marker.slice(-1));
    const list = addList(reader, marker.slice(-1), number);
    const node: MarkdownItemNodeType = { kind: "item", children: [] };
    list.children.push(node);
    pushContainer(reader, line, {
        kind: "item",
        node,
        list,
        width: spaces + marker.length + content,
        hasContent: !isEmpty,
        marker,
        isUsed: false,
    });
    line.position = Math.min(after + content, text.length);

    return true;
}

/**
 * Closes what the line does not continue, before a quote or an item opens.
 * `listMark` is the mark that all items of one list share.
 */
function openContainer(
    reader: ReaderType,
    line: LineType,
    listMark = "",
): void {
    closeContainers(reader, line.matched);
    markStart(reader, line.row, listMark);
}

/** Makes `container` the innermost one. */
function pushContainer(
    reader: ReaderType,
    line: LineType,
    container: ContainerType,
): void {
    reader.containers.push(container);
    line.matched = reader.containers.length;
    line.isOpening = true;
}

/**
 * The list that the next item goes into: the one just before it with the same
 * mark, or a new one.
 */
function addList(
    reader: ReaderType,
    mark: string,
    number: number,
): MarkdownListNodeType {
    const last = readChildren(reader).at(-1);
    if (last?.kind === "list" && last.mark === mark) {
        last.isLoose ||= isAfterEmptyLine(reader);
        reader.blankReach = undefined;

        return last;
    }

    const list: MarkdownListNodeType = {
        kind: "list",
        mark,
        start: Number.isNaN(number) ? undefined : number,
        isLoose: false,
        children: [],
    };
    addNode(reader, list);

    return list;
}

/** The nodes of the innermost quote or item, or of the document. */
function readChildren(reader: ReaderType): MarkdownNodeType[] {
    return reader.containers.at(-1)?.node.children ?? reader.found.tree;
}

/** The number of spaces from `from`. */
function countSpaces(text: string, from: number): number {
    let end = from;
    while (text.charAt(end) === " ") end += 1;

    return end - from;
}

/** Closes the open block, and the quotes and items after the first `count`. */
function closeContainers(reader: ReaderType, count: number): void {
    closeLeaf(reader);
    reader.containers.length = count;
}

/** Notes an empty line, and the innermost quote it is in. */
function noteBlank(reader: ReaderType): void {
    let reach = reader.containers.length;
    while (reach > 0 && reader.containers[reach - 1]!.kind !== "quote") {
        reach -= 1;
    }

    reader.blankReach = reach;
}

/** Whether an empty line parts the next node from the one before it. */
function isAfterEmptyLine(reader: ReaderType): boolean {
    // An empty line of a quote does not reach the lists around the quote.
    return (
        reader.blankReach !== undefined &&
        reader.blankReach <= reader.containers.length
    );
}

/** Notes that a block starts, when it is in no other and goes on no list. */
function markStart(reader: ReaderType, row: number, listMark = ""): void {
    if (reader.containers.length > 0) return;
    const { starts } = reader.found;
    const isSameList = listMark !== "" && listMark === reader.listMark;
    if (!isSameList && starts.at(-1) !== row) starts.push(row);
    reader.listMark = listMark;
}

/** Ends the open block: a paragraph gives up its link definitions. */
function closeLeaf(reader: ReaderType): void {
    const { leaf } = reader;
    reader.leaf = undefined;
    if (leaf?.kind === "paragraph") takeDefinitions(reader, leaf.block);
    if (leaf?.kind !== "indented") return;
    const { segments } = leaf.block;
    while (segments.at(-1)?.text.trim() === "") {
        segments.pop();
        noteBlank(reader);
    }
}

/** Moves the link definitions a paragraph starts with out of it. */
function takeDefinitions(
    reader: ReaderType,
    { segments }: { segments: MarkdownSegmentType[] },
): void {
    if (!segments[0]?.text.startsWith("[")) return;
    const text = segments.map((segment) => segment.text).join("\n");
    const offsets = findLineOffsets(text);
    const state = createLinkTargetState(text);
    let index = 0;
    while (text.charAt(index) === "[") {
        const definition = readLinkDefinition(text, index, state);
        if (definition === undefined) break;
        const { start, end, next, ...content } = definition;
        reader.found.definitions.push({
            ...content,
            start: findPosition(offsets, segments, start),
            end: findPosition(offsets, segments, end),
        });
        index = next;
    }

    const taken = offsets.indexOf(index);
    segments.splice(0, taken === -1 ? segments.length : taken);
}

/** Adds a block at the place the reader is at. */
function addBlock<Content extends BlockContentType>(
    reader: ReaderType,
    content: Content,
): Content & BlockPlaceType {
    const block = {
        ...content,
        quoteDepth: reader.containers.filter(({ kind }) => kind === "quote")
            .length,
        quote:
            reader.containers.find((container) => container.kind === "quote")
                ?.quote ?? 0,
        isAfterBlank: reader.isAfterBlank,
        items: readItems(reader.containers),
    };
    reader.isAfterBlank = false;
    reader.found.blocks.push(block as unknown as MarkdownBlockType);
    addNode(reader, block as unknown as MarkdownBlockType);

    return block;
}

/** The list items around the next block, which is noted in each of them. */
function readItems(containers: readonly ContainerType[]): MarkdownItemType[] {
    const items: MarkdownItemType[] = [];
    for (const container of containers) {
        if (container.kind !== "item") continue;
        items.push({ marker: container.marker, isFirst: !container.isUsed });
        container.isUsed = true;
    }

    return items;
}

/** The line from `column` on, with its tabs as written. */
function readSource(
    reader: ReaderType,
    row: number,
    column: number,
): MarkdownSegmentType {
    const source = reader.written[row]!;
    let index = 0;
    let width = 0;
    while (index < source.length && width < column) {
        width += source.charAt(index) === "\t" ? 4 - (width % 4) : 1;
        index += 1;
    }

    const spaces = " ".repeat(Math.max(0, width - column));

    return { row, column, text: spaces + source.slice(index) };
}

/** Whether a line is one whole tag and nothing else. */
function isTagLine(text: string): boolean {
    tagExpression.lastIndex = 0;

    return (
        tagExpression.test(text) &&
        text.slice(tagExpression.lastIndex).trim() === ""
    );
}

/** Whether a line cannot be a row of the table above it. */
function isTableEnd(rest: string, spaces: number): boolean {
    return (
        rest === "" ||
        spaces >= 4 ||
        rest.startsWith(">") ||
        atxExpression.test(rest) ||
        fenceExpression.test(rest) ||
        itemExpression.test(rest) ||
        ruleExpression.test(rest) ||
        findHtmlEnd(rest, true) !== undefined
    );
}

/** The cells of a table row, as written, each with its column. */
function splitTableRow({
    row,
    column,
    text,
}: MarkdownSegmentType): MarkdownSegmentType[] {
    const line = text.trim().replace(/^\||(?<!\\)\|$/g, "");
    let start = column + text.length - text.trimStart().length;
    if (text.trimStart().startsWith("|")) start += 1;

    return line.split(/(?<!\\)\|/).map((cell) => {
        const indent = cell.length - cell.trimStart().length;
        const segment = { row, column: start + indent, text: cell.trim() };
        start += cell.length + 1;

        return segment;
    });
}

/** The alignment a cell of the delimiter row asks for, if it names one. */
function readAlign(cell: string): TextTableAlignType | undefined {
    if (!cell.endsWith(":")) {
        return cell.startsWith(":") ? "left" : undefined;
    }

    return cell.startsWith(":") ? "center" : "right";
}

/** The first line of a GitHub alert. */
const alertExpression = /^\[!(note|tip|important|warning|caution)\]$/i;

/**
 * The blocks with the marker that starts a GitHub alert, such as `[!NOTE]`,
 * written as its plain word, `Note`. Only a quote that is in no list and no
 * other quote can be an alert.
 */
export function nameAlerts(
    blocks: readonly MarkdownBlockType[],
): MarkdownBlockType[] {
    return blocks.map((block, index) => {
        if (
            block.kind !== "paragraph" ||
            block.quoteDepth !== 1 ||
            block.items.length > 0 ||
            blocks[index - 1]?.quote === block.quote
        ) {
            return block;
        }

        const [first, ...rest] = block.segments;
        const word = alertExpression.exec(first?.text.trimEnd() ?? "")?.[1];
        if (word === undefined) return block;
        const text = word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();

        return { ...block, segments: [{ ...first!, text }, ...rest] };
    });
}
