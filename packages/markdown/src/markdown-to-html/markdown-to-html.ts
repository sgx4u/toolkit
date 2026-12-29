import { createExpansionBudget } from "../utils/expansion-budget.util.js";
import { normalizeLinkLabel } from "../utils/link-label.util.js";
import { readMarkdownBlocks } from "../utils/markdown-blocks.util.js";
import type {
    MarkdownBlockType,
    MarkdownBlocksType,
    MarkdownListNodeType,
    MarkdownNodeType,
    MarkdownSegmentType,
} from "../utils/markdown-blocks.util.js";
import { describeHeadings } from "../utils/markdown-headings.util.js";
import {
    escapeHtmlContent,
    renderInlineHtml,
    showHtml,
    writeAddressAttribute,
    writeTitleAttribute,
} from "./render-inline-html.js";
import type {
    HtmlReferenceType,
    InlineHtmlContextType,
} from "./render-inline-html.js";
import { decodeMarkdown } from "../utils/inline-tokens.util.js";
import { readTaskBox } from "../utils/markdown-task.util.js";
import type { MarkdownTaskBoxType } from "../utils/markdown-task.util.js";
import type { MarkdownToHtmlArgumentsType } from "./markdown-to-html.type.js";

/** What the blocks of one document are written with. */
type RenderStateType = {
    /** The pieces of the output; none is empty. */
    output: string[];
    context: InlineHtmlContextType;
    /** The lines of the document. */
    lines: readonly string[];
    /** The anchors of the headings, in order, when `id`s are asked for. */
    anchors: string[] | undefined;
    /** The limit on the cells added to short table rows. */
    takeCell: (size: number) => boolean;
};

/**
 * Renders Markdown as HTML, by CommonMark and with the tables, strikethrough,
 * task lists and bare addresses of GitHub.
 *
 * The call takes the Markdown or one arguments object. By default the result
 * is safe to put in a page: HTML in the document is shown as text, apart from
 * a `<br>` without attributes and an empty comment `<!---->`, and a link
 * or image whose address can run code (`javascript:`, `vbscript:`, `file:`,
 * or `data:` other than a PNG, GIF, JPEG, WebP, AVIF or BMP image) is written
 * without its address. Other schemes stay. Addresses are percent-encoded.
 * YAML or TOML front matter at the start is left out.
 *
 * The HTML is written as the CommonMark reference renderer writes it, one
 * block on its own line. A fenced code block with a language gets
 * `class="language-…"`. A task item starts with a disabled checkbox, and a
 * table column with a `:` in its delimiter row gets an `align` attribute. The
 * default rules of `sanitizeHtml` drop `input`, `class`, `id` and `align`, so
 * list them there if the cleaned result should keep them. A bare `http`,
 * `https`, `www.` or email address becomes a link. In the text of a link or an
 * image it is text, with its escapes and character references read.
 *
 * Differences from GitHub: a bare `ftp:`, `mailto:` or `xmpp:` address is
 * text, though the email address in one becomes a link, a bare web address may
 * have a `_` anywhere in its domain, a `www.` one may stand right after any
 * punctuation but `.`, `/` and `-`, a bare email address starts with a letter or a digit,
 * footnotes, alerts such as `[!NOTE]` and emoji names are text, and no HTML
 * tag is filtered out with `allowHtml`. Quotes and lists nested more than 50
 * deep are read as text, and images nested more than 32 deep are too. What
 * reference links and short table rows add by writing one part again is
 * limited to as many characters as the input has, and at least 100,000: past
 * that, a link stays as written and a row stays short. A table stops before a
 * row for which the short rows of the document would need more than 500,000
 * empty cells, and what follows is text. A NUL character becomes `U+FFFD`.
 * Empty input gives `""`. Nothing throws and no input is mutated.
 *
 * @decision Without `allowHtml` a `<br>` without attributes still breaks the line and `<!---->` is left out, because `htmlToMarkdown` writes both and neither can run code.
 *
 * @example
 * markdownToHtml("# Hello **world**")
 * // "<h1>Hello <strong>world</strong></h1>\n"
 * markdownToHtml("<b>a</b> [b](javascript:alert(1))")
 * // "<p>&lt;b&gt;a&lt;/b&gt; <a>b</a></p>\n"
 * markdownToHtml({ markdown: "a\nb", keepLineBreaks: true })
 * // "<p>a<br />\nb</p>\n"
 * @see {@link htmlToMarkdown} Converts the other way.
 * @see {@link stripMarkdown} Returns the plain text instead.
 * @see {@link extractHeadings} Returns the headings with the same anchors.
 * @see {@link closePartialMarkdown} Closes a reply that is still streaming.
 */
export function markdownToHtml(
    input: string | MarkdownToHtmlArgumentsType,
): string {
    const {
        markdown,
        allowHtml = false,
        includeHeadingIds = false,
        keepLineBreaks = false,
    } = typeof input === "string" ? { markdown: input } : input;
    const found = readMarkdownBlocks(markdown.replaceAll("\0", "\uFFFD"));
    const state: RenderStateType = {
        output: [],
        context: {
            references: readReferences(found),
            budget: createExpansionBudget(markdown.length),
            allowHtml,
            keepLineBreaks,
        },
        lines: found.lines,
        anchors: includeHeadingIds
            ? describeHeadings(found)
                  .map(({ anchor }) => anchor)
                  .reverse()
            : undefined,
        takeCell: createExpansionBudget(markdown.length).take,
    };
    renderNodes(state, found.tree, false);

    return state.output.join("");
}

/** The definitions by label, the first of each, ready to write. */
function readReferences({
    definitions,
}: MarkdownBlocksType): Map<string, HtmlReferenceType> {
    const references = new Map<string, HtmlReferenceType>();
    for (const { label, url, title } of definitions) {
        const key = normalizeLinkLabel(label);
        if (references.has(key)) continue;
        references.set(key, {
            address: writeAddressAttribute("href", decodeMarkdown(url)),
            title: writeTitleAttribute(title && decodeMarkdown(title)),
            isUsed: false,
        });
    }

    return references;
}

/**
 * Writes blocks. Those of an item in a tight list have no `<p>`. The tree is
 * at most about 100 levels deep, since quotes and lists stop at 50.
 */
function renderNodes(
    state: RenderStateType,
    nodes: readonly MarkdownNodeType[],
    isTight: boolean,
    task?: MarkdownTaskBoxType,
): void {
    for (const [index, node] of nodes.entries()) {
        if (node.kind === "paragraph") {
            renderParagraph(state, node, isTight, index ? undefined : task);
        } else if (node.kind === "list") {
            renderList(state, node);
        } else if (node.kind === "quote") {
            startLine(state);
            state.output.push("<blockquote>\n");
            renderNodes(state, node.children, false);
            startLine(state);
            state.output.push("</blockquote>\n");
        } else {
            startLine(state);
            renderLeaf(state, node);
        }
    }
}

/** Writes a paragraph, unless it held only link definitions. */
function renderParagraph(
    state: RenderStateType,
    { segments }: { segments: readonly MarkdownSegmentType[] },
    isTight: boolean,
    task: MarkdownTaskBoxType | undefined,
): void {
    if (segments.length === 0) return;
    const box = task
        ? `<input type="checkbox"${task.isDone ? ' checked=""' : ""} disabled="" /> `
        : "";
    const source = joinSegments(task?.segments ?? segments);
    const content = box + renderInlineHtml(source, state.context);
    if (isTight) {
        if (content !== "") state.output.push(content);
    } else {
        startLine(state);
        state.output.push(`<p>${content}</p>\n`);
    }
}

/** Writes a list with its items. */
function renderList(
    state: RenderStateType,
    { start, isLoose, children }: MarkdownListNodeType,
): void {
    const tag = start === undefined ? "ul" : "ol";
    const from =
        start === undefined || start === 1 ? "" : ` start="${String(start)}"`;
    startLine(state);
    state.output.push(`<${tag}${from}>\n`);
    for (const item of children) {
        const first = item.children[0];
        const task =
            first?.kind === "paragraph"
                ? readTaskBox(first.segments, state.lines)
                : undefined;
        startLine(state);
        state.output.push("<li>");
        renderNodes(state, item.children, !isLoose, task);
        state.output.push("</li>\n");
    }

    startLine(state);
    state.output.push(`</${tag}>\n`);
}

/** Starts a new line of output, unless it is at one. */
function startLine({ output }: RenderStateType): void {
    const last = output.at(-1);
    if (last !== undefined && !last.endsWith("\n")) output.push("\n");
}

/** Writes a rule, heading, table, code block or HTML block. */
function renderLeaf(
    state: RenderStateType,
    node: Exclude<MarkdownBlockType, { kind: "paragraph" }> | { kind: "rule" },
): void {
    const { output, context } = state;
    if (node.kind === "rule") {
        output.push("<hr />\n");
    } else if (node.kind === "heading") {
        const tag = `h${String(node.level)}`;
        const anchor = state.anchors?.pop();
        const id = anchor ? ` id="${escapeHtmlContent(anchor)}"` : "";
        const content = renderInlineHtml(joinSegments(node.segments), context);
        output.push(`<${tag}${id}>${content}</${tag}>\n`);
    } else if (node.kind === "table") {
        renderTable(state, node);
    } else if (node.kind === "html") {
        const html = node.segments.map(({ text }) => text).join("\n");
        if (context.allowHtml) output.push(`${html}\n`);
        else {
            const text = showHtml(html.trim(), context.keepLineBreaks);
            if (text !== "") output.push(`<p>${text}</p>\n`);
        }
    } else {
        // The language is the first word of what follows the fence.
        const info = node.kind === "fence" ? node.info : "";
        const language = decodeMarkdown(info.split(/\s/, 1)[0]!);
        const attribute = language
            ? ` class="language-${escapeHtmlContent(language)}"`
            : "";
        const code = node.segments.map(({ text }) => `${text}\n`).join("");
        output.push(
            `<pre><code${attribute}>${escapeHtmlContent(code)}</code></pre>\n`,
        );
    }
}

/** Writes a table. */
function renderTable(
    state: RenderStateType,
    {
        header,
        rows,
        markedAlign,
    }: Extract<MarkdownBlockType, { kind: "table" }>,
): void {
    const { output, context, takeCell } = state;
    const writeRow = (
        tag: "th" | "td",
        cells: readonly MarkdownSegmentType[],
    ): void => {
        output.push("<tr>\n");
        for (const [column, align] of markedAlign.entries()) {
            const cell = cells[column];
            const attribute = align ? ` align="${align}"` : "";
            // A short row is filled with empty cells, within the limit.
            if (cell === undefined && !takeCell(10)) break;
            const content = renderInlineHtml(
                cell?.text.replaceAll("\\|", "|") ?? "",
                context,
            );
            output.push(`<${tag}${attribute}>${content}</${tag}>\n`);
        }

        output.push("</tr>\n");
    };
    output.push("<table>\n<thead>\n");
    writeRow("th", header);
    output.push("</thead>\n");
    if (rows.length > 0) {
        output.push("<tbody>\n");
        for (const row of rows) writeRow("td", row);
        output.push("</tbody>\n");
    }

    output.push("</table>\n");
}

/** The lines of a paragraph or heading, without white space at the end. */
function joinSegments(segments: readonly MarkdownSegmentType[]): string {
    const source = segments.map(({ text }) => text).join("\n");
    let end = source.length;
    while (" \t\n".includes(source.charAt(end - 1) || "x")) end -= 1;

    return source.slice(0, end);
}
