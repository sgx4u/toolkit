import { parseHtml } from "@sgx4u/html";
import type { HtmlElementNodeType, HtmlNodeType } from "@sgx4u/html";
import type { TextTableAlignType } from "@sgx4u/string";
import { formatCodeBlock } from "../format-code-block/format-code-block.js";
import { createExpansionBudget } from "../utils/expansion-budget.util.js";
import type { HtmlToMarkdownArgumentsType } from "./html-to-markdown.type.js";
import type { RenderContextType } from "./render-context.js";
import { isLineNumbers, readCode } from "./read-code.js";
import { blockElements } from "./read-inline.js";
import { renderCell, renderLine, renderParagraphs } from "./render-inline.js";

type TableCellType = {
    text: string;
    align: TextTableAlignType | undefined;
};

/** Elements that hold nothing to read. */
const unreadableElements =
    /* @__PURE__ */ "script style noscript template title svg math iframe object embed canvas".split(
        " ",
    );

/** Lists and quotes nested deeper than this are not indented further. */
const maximumNesting = 20;

/** Characters of a wrapper's language that are not counted. */
const freeLanguageLength = 50;

/** The most columns a table cell can span. */
const maximumSpan = 100;

/** What an empty cell adds to a row. */
const emptyCellLength = 3;

/**
 * Converts HTML to Markdown.
 *
 * The call takes the HTML or one arguments object. Headings, paragraphs,
 * emphasis, strikethrough, code, fenced code with its language, links,
 * images, ordered, unordered and task lists, quotes, tables, `hr` and `br`
 * are written as GitHub reads them; any other element gives its content. An
 * ordered list is numbered from `start` and the `value` of its items, and
 * always upwards, also with `reversed`.
 * A code block takes its language from a `language-` or `lang-` class, or
 * from the `highlight-source-` class GitHub puts around it. Inside `pre`, a
 * `br`, a block element, a table row, adjacent `code` elements and adjacent
 * elements with the class `line` each end a line. Line numbers that a
 * highlighter marks with a class such as `lineno`, `ln` or
 * `rouge-gutter` are left out, and a table of one row that holds line numbers
 * in one `pre` and code in another becomes the code alone. Other lines that
 * only a style sheet sets apart are joined. A `br` in a
 * table cell is written as `<br>`, and the columns a `colspan` or `rowspan`
 * takes up are left as empty cells. A list right after a list of its kind
 * gets the other marker. Code spans that touch are written as one, and an
 * empty comment `<!---->` keeps apart what would otherwise be read as one run
 * of backticks, `*` or `~`, or as a character reference. It also follows a
 * mark that would not close because the mark after it is left out.
 *
 * A bare `http`, `https` or email address in text is written between `<` and
 * `>`, so that CommonMark and GitHub both link to it as it is. A web address
 * ends before a space, a curly double quote, a guillemet, `…`, full-width
 * punctuation such as `。`, `।`, or Chinese, Japanese, Korean or Thai text
 * written right after the domain; such text in a path stays. A `www.` address
 * stays as it is, or is written as a link when it needs an escape or a
 * character outside ASCII follows it without a space. A nested list whose
 * markers would read as a rule starts on the line below.
 *
 * Some things are lost on purpose, since Markdown cannot write them.
 * Punctuation at the edge of bold, italic or strikethrough stays outside when
 * a letter follows on the other side, as in `**Note**:text`. The mark is left
 * out where code, a link, an image or another mark stands at that edge. Bold
 * and italic around whole blocks, and marks inside code, are left out, and an
 * image in a code block is its alternative text. A heading is one line, and so
 * is a table cell, apart from its `<br>`; blocks inside a link or a cell are
 * joined. A table has at most 100 columns, lists and quotes are not indented
 * past 20 levels, and a link with no content is left out. Code in a link that
 * could turn it into a link definition, as in `a]:`, is written as text. Bold
 * inside italic, or italic inside bold, is left out where CommonMark would
 * pair its `*` with the outer mark, as the second bold in
 * `<i><b>H</b>yper<b>T</b>ext</i>`. Strikethrough that overlaps both inside
 * a word may still be read another way. The content of
 * `script`, `style`, `noscript`, `template`, `title`, `svg`, `math`, `iframe`,
 * `object`, `embed` and `canvas` is left out, as are comments. What one part
 * of the HTML adds by being written again is limited to as many characters as
 * the HTML has, and at least 100,000: past that, a link that spans paragraphs
 * keeps only its text in the later ones, a `colspan` or `rowspan` no longer
 * leaves empty cells, and an address stays relative where `baseUrl` would add
 * more than 200 characters. Text is escaped only where it would read as
 * Markdown. A `www.`, `http://`, `https://` or `ftp://` that is not written as
 * a link gets a `\` before its `.` or `:` where GitHub could otherwise link it
 * over an escape. An `hr` that starts the result is written `***`, and a first
 * line of `+++` gets a `\`, so that neither opens front matter. A
 * `javascript:`, `vbscript:` or `data:` link keeps its text only, and such an
 * image its alternative text. This is a conversion, not a safety filter for
 * the page the Markdown ends up in. Empty input gives `""`. Nothing throws and
 * no input is mutated.
 *
 * @decision Bold or italic inside the other is left out where it would be misread, because lost bold is better than stray `*` in the text.
 *
 * @example
 * htmlToMarkdown("<h1>Hi</h1><p>A <b>bold</b> move.</p>") // "# Hi\n\nA **bold** move."
 * htmlToMarkdown("<p>See https://x.io/_a</p>") // "See <https://x.io/_a>"
 * htmlToMarkdown("<ul><li>One<ul><li>Two</li></ul></li></ul>") // "- One\n  - Two"
 * htmlToMarkdown("<p><b>Title<br><br>Body</b></p>") // "**Title**\n\n**Body**"
 * htmlToMarkdown({ html: '<a href="/docs">Docs</a>', baseUrl: "https://example.com" }) // "[Docs](https://example.com/docs)"
 * @see {@link stripMarkdown} Returns the plain text of Markdown.
 * @see {@link formatMarkdownTable} Writes rows as a table.
 * @see {@link formatCodeBlock} Writes code as a fenced block.
 * @see {@link markdownToHtml} Converts the other way.
 */
export function htmlToMarkdown(
    input: string | HtmlToMarkdownArgumentsType,
): string {
    const {
        html,
        baseUrl,
        includeImages = true,
        ignoreTags = [],
    } = typeof input === "string" ? { html: input } : input;
    const context: RenderContextType = {
        baseUrl,
        includeImages,
        ignoredTags: new Set([
            ...unreadableElements,
            ...ignoreTags.map((tag) => tag.toLowerCase()),
        ]),
        nesting: 0,
        holdsBlock: new Map(),
        budget: createExpansionBudget(html.length),
    };

    const blocks = renderBlocks(parseHtml(html), context);
    // A first line of `---` or `+++` would open front matter.
    if (blocks[0] === "---") blocks[0] = "***";
    const markdown = blocks.join("\n\n");

    return /^\+\+\+(?=\n|$)/.test(markdown) ? `\\${markdown}` : markdown;
}

/**
 * Writes the nodes of one container as blocks. A list right after a list of
 * its kind takes the other marker, or the two would be read as one and
 * numbered as one.
 */
function renderBlocks(
    nodes: HtmlNodeType[],
    context: RenderContextType,
): string[] {
    return separateLists(collectBlocks(nodes, context));
}

/**
 * Writes nodes as blocks that still have to go through `separateLists`, once
 * for all wrappers inside each other. Text and inline elements in a row are
 * one block.
 */
function collectBlocks(
    nodes: HtmlNodeType[],
    context: RenderContextType,
): string[] {
    const blocks: string[] = [];
    let run: HtmlNodeType[] = [];
    const endRun = (): void => {
        append(blocks, renderParagraphs(run, context));
        run = [];
    };
    for (const node of nodes) {
        if (node.type !== "element" || !isBlock(node, context)) {
            run.push(node);
            continue;
        }

        endRun();
        if (!context.ignoredTags.has(node.name)) {
            append(blocks, renderBlock(node, context));
        }
    }

    endRun();

    return blocks;
}

/** Adds `items` to `list`. A spread overflows the stack on a long list. */
function append(list: string[], items: readonly string[]): void {
    for (const item of items) list.push(item);
}

/** Gives each list after a list with the same marker the other marker. */
function separateLists(blocks: readonly string[]): string[] {
    const isDashed = /^-(?=[ \n]|$)/;
    const isNumbered = /^\d{1,9}\. /;
    const separated: string[] = [];
    for (const block of blocks) {
        const previous = separated.at(-1) ?? "";
        if (isDashed.test(block) && isDashed.test(previous)) {
            separated.push(block.replaceAll(/^-(?= |$)/gm, "+"));
        } else if (isNumbered.test(block) && isNumbered.test(previous)) {
            separated.push(block.replaceAll(/^(\d{1,9})\. /gm, "$1) "));
        } else separated.push(block);
    }

    return separated;
}

/** Whether an element is a block or wraps one. A link stays in its line. */
function isBlock(node: HtmlNodeType, context: RenderContextType): boolean {
    if (node.type !== "element") return false;
    if (blockElements.has(node.name)) return true;
    if (node.name === "a") return false;
    let holds = context.holdsBlock.get(node);
    if (holds === undefined) {
        holds = node.children.some((child) => isBlock(child, context));
        context.holdsBlock.set(node, holds);
    }

    return holds;
}

/** Writes one block element, for `separateLists` too. */
function renderBlock(
    element: HtmlElementNodeType,
    context: RenderContextType,
): string[] {
    const { name, children } = element;
    if (/^h[1-6]$/.test(name)) {
        const text = renderLine(children, context);
        if (text === "") return [];
        // A last run of `#` after a space would be read as the closing mark.
        const safe = /(?:^| )#+$/.test(text) ? `${text.slice(0, -1)}\\#` : text;
        return [`${"#".repeat(Number(name[1]))} ${safe}`];
    }
    if (name === "hr") return ["---"];
    if (name === "pre") return renderCodeBlock(element, context);
    if (name === "blockquote") return renderQuote(element, context);
    if (name === "ul" || name === "ol" || name === "menu") {
        return renderList(element, context);
    }
    if (name === "table") return renderTable(element, context);

    const language = /(?:^|\s)highlight-(?:source|text)-([a-z0-9+#]+)/.exec(
        element.attributes.class ?? "",
    )?.[1];
    if (language === undefined) return collectBlocks(children, context);

    return collectBlocks(children, { ...context, codeLanguage: language });
}

/** Writes `pre` as a fenced code block, with the language of its class. */
function renderCodeBlock(
    element: HtmlElementNodeType,
    context: RenderContextType,
): string[] {
    const code = readCode(element, context).replace(/\n$/, "");
    if (code.trim() === "") return [];
    let classes = element.attributes.class ?? "";
    for (const node of element.children) {
        if (node.type === "element" && node.name === "code") {
            classes += ` ${node.attributes.class ?? ""}`;
        }
    }

    let language = /(?:^|\s)(?:language|lang)-([\p{L}\p{N}_+#.-]+)/u.exec(
        classes,
    )?.[1];
    // One wrapper gives its language to every block in it.
    const shared = context.codeLanguage;
    if (
        language === undefined &&
        shared !== undefined &&
        context.budget.take(Math.max(0, shared.length - freeLanguageLength))
    ) {
        language = shared;
    }

    return [formatCodeBlock({ code, language: language ?? "" })];
}

/** Writes a quote with `>` in front of each line. */
function renderQuote(
    element: HtmlElementNodeType,
    context: RenderContextType,
): string[] {
    context.nesting += 1;
    const inside = renderBlocks(element.children, context).join("\n\n");
    context.nesting -= 1;
    if (inside === "" || context.nesting >= maximumNesting) {
        return inside === "" ? [] : [inside];
    }

    return [
        inside
            .split("\n")
            .map((line) => (line === "" ? ">" : `> ${line}`))
            .join("\n"),
    ];
}

/**
 * Writes a list. An element outside an `li` joins the item before it, or
 * stands before the list when there is none.
 */
function renderList(
    element: HtmlElementNodeType,
    context: RenderContextType,
): string[] {
    // An empty `start` is 1, as in a browser.
    let number = readNumber(element.attributes.start, 1);
    const before: string[] = [];
    const items: string[] = [];
    let marker = "- ";
    context.nesting += 1;
    for (const node of element.children) {
        if (node.type !== "element") {
            const [text] = renderParagraphs([node], context);
            if (text !== undefined) items.push(`${marker}${text}`);
            continue;
        }
        if (context.ignoredTags.has(node.name)) continue;
        if (node.name !== "li") {
            for (const block of renderBlocks([node], context)) {
                if (items.length === 0) {
                    before.push(block);
                    continue;
                }

                const gap = canFollowText(block) ? "" : "\n";
                items.push(gap + indent(block, marker.length, context));
            }

            continue;
        }

        number = readNumber(node.attributes.value, number);
        marker = element.name === "ol" ? `${number}. ` : "- ";
        number += 1;
        items.push(renderItem(node, marker, context));
    }

    context.nesting -= 1;

    return items.length === 0 ? before : [...before, items.join("\n")];
}

/** A list number as written, or `fallback`. An empty one is as none. */
function readNumber(value: string | undefined, fallback: number): number {
    const number = Number(value?.trim() || fallback);

    return Number.isInteger(number) && number >= 0 && number < 1e9
        ? number
        : fallback;
}

/** Writes one list item, with its task box. */
function renderItem(
    element: HtmlElementNodeType,
    marker: string,
    context: RenderContextType,
): string {
    let body = "";
    for (const block of renderBlocks(element.children, context)) {
        const gap = canFollowText(block) ? "\n" : "\n\n";
        body += body === "" ? block : `${gap}${block}`;
    }

    // `- ---` is a rule of its own, not an item that holds one.
    if (marker === "- ") body = body.replace(/^---(?=\n|$)/, "***");
    const box = findCheckbox(element, context);
    if (box !== undefined) {
        const tick = box.attributes.checked === undefined ? " " : "x";
        body = `[${tick}] ${body}`;
    }

    const indented = indent(body, marker.length, context);
    const item = `${marker}${indented.trimStart()}`;
    // Three markers in a row would be read as a rule.
    if (!/^(?:- *){3,}(?=\n|$)/.test(item)) return item;

    return `${marker.trimEnd()}\n${indented}`;
}

/**
 * Whether a block is a list that can follow a line of text without an empty
 * line. Only one that starts at 1 can, and an empty first item would make the
 * text above it a heading.
 */
function canFollowText(block: string): boolean {
    return /^(?:[-+] |1[.)] )[^\n]/.test(block);
}

/** The checkbox that starts an item, also inside its `p` or `label`. */
function findCheckbox(
    element: HtmlElementNodeType,
    context: RenderContextType,
): HtmlElementNodeType | undefined {
    const first = element.children.find(
        (node) => node.type !== "text" || node.text.trim() !== "",
    );
    if (first?.type !== "element" || context.ignoredTags.has(first.name)) {
        return undefined;
    }
    if (first.name === "p" || first.name === "label") {
        return findCheckbox(first, context);
    }

    return first.name === "input" && first.attributes.type === "checkbox"
        ? first
        : undefined;
}

/** Indents every line that is not empty. */
function indent(
    text: string,
    width: number,
    context: RenderContextType,
): string {
    if (context.nesting > maximumNesting) return text;

    return text
        .split("\n")
        .map((line) => (line === "" ? "" : `${" ".repeat(width)}${line}`))
        .join("\n");
}

/** Writes a table. The first row is the header, as GitHub needs one. */
function renderTable(
    element: HtmlElementNodeType,
    context: RenderContextType,
): string[] {
    const rows: HtmlElementNodeType[] = [];
    const captions: string[] = [];
    collectRows(element, context, rows, captions);
    const listing = findListing(rows, context);
    if (listing !== undefined) {
        return [...captions, ...collectBlocks(listing.children, context)];
    }

    // For each column, how many more rows a cell above it reaches into.
    const spanned: number[] = [];
    const cells = rows.map((row) => readCells(row, context, spanned));
    if (cells.every((row) => row.every((cell) => cell.text === ""))) {
        return captions;
    }

    const header = cells[0]!;
    let width = 0;
    for (const row of cells) width = Math.max(width, row.length);
    width = Math.min(width, maximumSpan);
    const lines = [
        formatRow(
            Array.from({ length: width }, (_, i) => header[i]?.text ?? ""),
        ),
        formatRow(
            Array.from({ length: width }, (_, i) =>
                formatAlign(header[i]?.align),
            ),
        ),
        ...cells
            .slice(1)
            .map((row) =>
                formatRow(row.slice(0, width).map((cell) => cell.text)),
            ),
    ];

    return [...captions, lines.join("\n")];
}

/** Finds the rows of a table, without those of a table inside a cell. */
function collectRows(
    element: HtmlElementNodeType,
    context: RenderContextType,
    rows: HtmlElementNodeType[],
    captions: string[],
): void {
    for (const node of element.children) {
        if (node.type !== "element" || context.ignoredTags.has(node.name)) {
            continue;
        }
        if (node.name === "tr") rows.push(node);
        else if (node.name === "caption") {
            append(captions, collectBlocks(node.children, context));
        } else collectRows(node, context, rows, captions);
    }
}

/**
 * The code cell of a table that highlighters write around a numbered listing:
 * one row of two cells with a `pre` each, the first of line numbers only.
 */
function findListing(
    rows: readonly HtmlElementNodeType[],
    context: RenderContextType,
): HtmlElementNodeType | undefined {
    const cells = rows[0]?.children.filter(
        (node) => node.type === "element",
    ) as HtmlElementNodeType[] | undefined;
    if (rows.length !== 1 || cells?.length !== 2) return undefined;
    const [numbers, code] = cells.map((cell) => findPre(cell));

    return numbers !== undefined &&
        code !== undefined &&
        isLineNumbers(readCode(numbers, context))
        ? cells[1]
        : undefined;
}

/** The first `pre` inside an element. */
function findPre(
    element: HtmlElementNodeType,
): HtmlElementNodeType | undefined {
    for (const node of element.children) {
        if (node.type !== "element") continue;
        const found = node.name === "pre" ? node : findPre(node);
        if (found !== undefined) return found;
    }

    return undefined;
}

/**
 * The cells of a row as one line each, with an empty cell for each column
 * that a `colspan`, or a `rowspan` from a row above, takes up. `spanned` is
 * changed for the next row. Once empty cells no longer fit the budget, spans
 * are not followed any more, so short rows cannot use up the memory.
 */
function readCells(
    row: HtmlElementNodeType,
    context: RenderContextType,
    spanned: number[],
): TableCellType[] {
    const cells: TableCellType[] = [];
    /** Adds an empty cell, or forgets every span when it no longer fits. */
    const addEmptyCell = (): boolean => {
        if (!context.budget.take(emptyCellLength)) {
            spanned.length = 0;

            return false;
        }

        cells.push({ text: "", align: undefined });

        return true;
    };
    const skipSpanned = (): void => {
        while ((spanned[cells.length] ?? 0) > 0) {
            spanned[cells.length]! -= 1;
            if (!addEmptyCell()) return;
        }
    };
    for (const node of row.children) {
        if (node.type !== "element") continue;
        if (node.name !== "td" && node.name !== "th") continue;
        if (context.ignoredTags.has(node.name)) continue;
        skipSpanned();
        const columns = Number(node.attributes.colspan ?? 1);
        const below = Number(node.attributes.rowspan ?? 1) - 1;
        const first = cells.length;
        cells.push({
            text: renderCell(node.children, context),
            align: readAlign(node),
        });
        for (let i = 1; i < Math.min(columns, maximumSpan); i += 1) {
            if (!addEmptyCell()) break;
        }

        if (below > 0 && first < maximumSpan) {
            for (let column = first; column < cells.length; column += 1) {
                spanned[column] = below;
            }
        }
    }

    // Columns after the last cell that are still taken up.
    for (let column = cells.length; column < spanned.length; column += 1) {
        if ((spanned[column] ?? 0) === 0) continue;
        while (cells.length < column) {
            if (!addEmptyCell()) return cells;
        }

        skipSpanned();
    }

    return cells;
}

/** The alignment a cell asks for. */
function readAlign(cell: HtmlElementNodeType): TextTableAlignType | undefined {
    const value = /text-align:\s*([a-z]+)/i.exec(cell.attributes.style ?? "");

    const align = (value?.[1] ?? cell.attributes.align)?.toLowerCase();

    return align === "left" || align === "center" || align === "right"
        ? align
        : undefined;
}

/** One table line. */
function formatRow(cells: string[]): string {
    return `| ${cells.join(" | ")} |`;
}

/** The divider under the header for one column. */
function formatAlign(align: TextTableAlignType | undefined): string {
    if (align === "center") return ":-:";
    if (align === "right") return "--:";

    return align === "left" ? ":--" : "---";
}
