import { readLinkAddresses } from "../utils/link-label.util.js";
import {
    nameAlerts,
    readMarkdownBlocks,
} from "../utils/markdown-blocks.util.js";
import type { MarkdownBlockType } from "../utils/markdown-blocks.util.js";
import { stripInlineMarkdown } from "../utils/strip-inline-markdown.util.js";
import { trimTextLine } from "../utils/lines.util.js";
import { readTaskBox } from "../utils/markdown-task.util.js";

/** The marker that starts a footnote of GitHub. */
const footnoteExpression = /^\[\^[^\]\s]+\]:[ \t]*/;

/**
 * Returns the plain text of a Markdown document, for a preview or a search
 * index.
 *
 * Headings, emphasis, strikethrough, links, images, code, quotes, lists, task
 * boxes, tables and rules lose their markers. A link keeps its label, an
 * image its alternative text and code its content. The cells of a table row
 * are joined with a space. A link definition is removed. The marker of a
 * GitHub alert, such as `[!NOTE]`, is written as its word, `Note`. HTML tags,
 * comments, blocks and character references stay as written. YAML or TOML front
 * matter at the start is left out, as {@link splitFrontMatter} reads it.
 *
 * Blocks and emphasis follow CommonMark, so code in a quote or a list keeps its
 * content, and `snake_case` and `2 * 3 * 4` stay. In a bare `http`, `https` or
 * `www.` address such as `https://a.com/__init__.py`, `*`, `_` and `~` stay, as
 * GitHub reads them. Curly double quotes, `…`, full-width punctuation such as
 * `。`, `।`, and Chinese, Japanese, Korean or Thai text written right after the
 * domain end the address. A later paragraph of a footnote that is indented
 * four spaces is read as indented code and keeps its marks.
 *
 * Blank lines between blocks become one; those inside code or an HTML block
 * stay. White space at the end of the result is removed. Nothing throws and no
 * input is mutated.
 *
 * @example
 * stripMarkdown("# Hello **world**") // "Hello world"
 * stripMarkdown("- [x] Read [the *guide*](https://example.com)") // "Read the guide"
 * stripMarkdown("snake_case and 2 * 3 * 4") // "snake_case and 2 * 3 * 4"
 * @see {@link convertMarkdownForChat} Keeps the formatting, for a chat app.
 * @see {@link escapeMarkdown} Escapes Markdown punctuation.
 * @see {@link extractCodeBlocks} Returns the fenced code blocks of Markdown.
 * @see {@link extractHeadings} Returns the ATX and setext headings of Markdown.
 * @see {@link splitFrontMatter} Separates Markdown front matter from the body.
 * @see {@link extractMarkdownTables} Returns the cells of each table.
 * @see {@link extractMarkdownTasks} Returns the items of its task lists.
 * @see {@link closePartialMarkdown} Closes what a cut-off reply leaves open.
 */
export function stripMarkdown(text: string): string {
    const { blocks, definitions, lines } = readMarkdownBlocks(text);
    const references = readLinkAddresses(definitions);
    const parts: string[] = [];
    let isAfterBlank = false;
    for (const block of nameAlerts(blocks)) {
        isAfterBlank ||= block.isAfterBlank;
        const isVerbatim =
            block.kind === "fence" ||
            block.kind === "indented" ||
            block.kind === "html";
        const stripped = stripBlock(block, references, lines);
        const written = isVerbatim ? [stripped.join("\n")] : stripped;
        for (let part of written) {
            if (part.trim() === "") {
                isAfterBlank = true;
                continue;
            }
            if (!isVerbatim) part = part.replace(/\n{3,}/g, "\n\n");
            if (parts.length === 0) {
                // The indent of code is content; that of text is not.
                if (!isVerbatim) part = part.trimStart();
            } else if (isAfterBlank) parts.push("");

            parts.push(part);
            isAfterBlank = false;
        }
    }

    return parts.join("\n").trimEnd();
}

/** The plain lines of one block. `lines` are those of the document. */
function stripBlock(
    block: MarkdownBlockType,
    references: ReadonlyMap<string, string>,
    lines: readonly string[],
): string[] {
    if (block.kind === "table") {
        return [block.header, ...block.rows].map((row) =>
            row
                .map((cell) =>
                    stripInlineMarkdown(
                        cell.text.replaceAll("\\|", "|"),
                        references,
                    ),
                )
                .filter((cell) => cell !== "")
                .join(" "),
        );
    }
    if (block.kind !== "paragraph" && block.kind !== "heading") {
        return block.segments.map((segment) => segment.text);
    }

    const { segments } =
        (block.kind === "paragraph" && readTaskBox(block.segments, lines)) ||
        block;
    const written = segments.map((segment) => trimTextLine(segment.text));

    return splitFootnotes(written).map((part) =>
        stripInlineMarkdown(part, references),
    );
}

/** The lines joined, cut before each footnote and without its marker. */
function splitFootnotes(lines: readonly string[]): string[] {
    const parts: string[][] = [];
    for (const line of lines) {
        const content = line.replace(footnoteExpression, "");
        if (parts.length === 0 || content !== line) parts.push([content]);
        else parts.at(-1)!.push(content);
    }

    return parts.map((part) => part.join("\n"));
}
