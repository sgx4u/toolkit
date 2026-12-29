import { formatTextTable, getDisplayWidth } from "@sgx4u/string";
import { stripInlineMarkdown } from "../utils/strip-inline-markdown.util.js";
import type {
    InlineLinkMarksType,
    InlineOutputType,
} from "../utils/strip-inline-markdown.util.js";
import { createExpansionBudget } from "../utils/expansion-budget.util.js";
import type { ExpansionBudgetType } from "../utils/expansion-budget.util.js";
import { readLinkAddresses } from "../utils/link-label.util.js";
import type { LinkReferencesType } from "../utils/link-label.util.js";
import {
    nameAlerts,
    readMarkdownBlocks,
} from "../utils/markdown-blocks.util.js";
import type {
    MarkdownBlocksType,
    MarkdownBlockType,
} from "../utils/markdown-blocks.util.js";
import { decodeMarkdown } from "../utils/inline-tokens.util.js";
import { joinTextLines } from "../utils/markdown-source.util.js";
import type {
    ChatFormatType,
    ConvertMarkdownForChatArgumentsType,
} from "./convert-markdown-for-chat.type.js";

/** An address that starts with a scheme, such as `https:` or `mailto:`. */
const schemeExpression = /^[a-z][a-z\d+.-]+:/i;

/** The most characters the padded tables of a document may take together. */
const maximumPaddedLength = 10_000_000;

/** The characters MarkdownV2 reads as markup in text. */
const telegramExpression = /[_*[\]()~`>#+\-=|{}.!\\]/g;

/** A `<br>` tag. */
const breakExpression = /^<br\s*\/?>$/i;

/** Each `<br>` tag of an HTML block. */
const blockBreakExpression = /<br\s*\/?>/i;

/**
 * Rewrites a Markdown document in the markup a chat app reads: Slack mrkdwn,
 * Telegram MarkdownV2 or WhatsApp formatting.
 *
 * Bold, italic, strikethrough and code take the marks of the app, and a
 * heading becomes a bold line. Line breaks stay as written, and bold, italic
 * and strikethrough over a line break are marked on each line. A link whose
 * text is written over two lines gets a space there. The indent and the
 * numbers of a list stay. A bullet is `•`, or `-` for WhatsApp. Quotes
 * nested in quotes become one quote, and quotes that are apart stay apart.
 * The marker of a GitHub alert, such as `[!NOTE]`, is written as its word,
 * `Note`. A table becomes a code block with aligned columns, without the
 * emphasis in its cells. The padded tables of a document hold at most 10
 * million characters together: a table that would pass that is written
 * without padding and without the line under its header. A code block keeps its
 * language only for Telegram. A code block or table in a list or a quote
 * stands on its own, without the indent or the `>`.
 *
 * A link is `<url|text>` for Slack and `[text](url)` for Telegram. WhatsApp
 * has no link with text, so it is written `text (url)`, or the address once
 * when the text is the address, or the text without an empty address. An
 * address without a scheme, such as `docs/a.md` or `#top`, is written that
 * way in every format. An image is a link with its alternative text, and an
 * image inside a link is only that text. Reference links are resolved. Once
 * the addresses of reference links that are used again, with the list indents
 * of further lines, add up to more characters than the document has, and more
 * than 100,000, a further address stays as written and further lines lose the
 * indent.
 *
 * In a bare `http`, `https` or `www.` address, `*`, `_` and `~` are text, as
 * in {@link stripMarkdown}.
 *
 * Text is escaped for Slack (`&`, `<`, `>`) and Telegram. Slack and WhatsApp
 * have no escape for `*`, `_`, `~` and backticks, so one that stands in the
 * text can format it, and both may show a mark inside a word as it is. A
 * code block that holds three backticks ends early there.
 *
 * Front matter, link definitions, thematic breaks and HTML comments are left
 * out. A `<br>` is a line break, and other HTML shows as written. Math and
 * footnotes are text. Split a long document before this call, with
 * {@link splitMarkdownBlocks}, to keep each message within the limit of the
 * app. Nothing throws and no input is mutated.
 *
 * @example
 * convertMarkdownForChat({ markdown: "**Done** in *2* s", format: "slack" })
 * // "*Done* in _2_ s"
 * convertMarkdownForChat({ markdown: "Version 1.2!", format: "telegram" })
 * // "Version 1\\.2\\!"
 * convertMarkdownForChat({
 *     markdown: "## Notes\n\n- [log](https://example.com)",
 *     format: "whatsapp",
 * })
 * // "*Notes*\n\n- log (https://example.com)"
 * @see {@link stripMarkdown} Returns the plain text of a Markdown document.
 * @see {@link splitMarkdownBlocks} Cuts a document into its blocks.
 */
export function convertMarkdownForChat({
    markdown,
    format,
}: ConvertMarkdownForChatArgumentsType): string {
    const { blocks, definitions } = readMarkdownBlocks(markdown);
    const budget = createExpansionBudget(markdown.length);
    const references = createReferences(definitions, budget);
    const padding = createExpansionBudget(maximumPaddedLength);

    const lines: string[] = [];
    /** The quote of what was written last, or 0. */
    let quote = 0;
    /** Whether an empty line comes before what is written next. */
    let isAfterBlank = false;
    for (const block of nameAlerts(blocks)) {
        isAfterBlank ||= block.isAfterBlank;
        const written = writeBlock(block, {
            references,
            format,
            budget,
            padding,
        });
        if (written === undefined) continue;
        const isSameQuote = quote > 0 && block.quote === quote;
        const isNextQuote = quote > 0 && block.quote > 0 && !isSameQuote;
        // An empty line without `>` keeps two quotes apart.
        const isApart = isNextQuote && block.items.length === 0;
        if (lines.length > 0 && (isAfterBlank || isApart)) {
            lines.push(isSameQuote ? ">" : "");
        }

        lines.push(written);
        quote = block.quote;
        isAfterBlank = false;
    }

    return lines.join("\n");
}

/**
 * The address of each label. What uses of a label after its first add is
 * limited, so past the limit the label reads as one with no definition.
 */
function createReferences(
    definitions: MarkdownBlocksType["definitions"],
    budget: ExpansionBudgetType,
): LinkReferencesType<string> {
    const addresses = readLinkAddresses(definitions);
    const used = new Set<string>();

    return {
        size: addresses.size,
        get: (key) => {
            const address = addresses.get(key);
            if (address === undefined) return undefined;
            if (used.has(key) && !budget.take(address.length)) return undefined;
            used.add(key);

            return address;
        },
    };
}

/** One block with its quote and list marks, or `undefined` when empty. */
function writeBlock(
    block: MarkdownBlockType,
    {
        references,
        format,
        budget,
        padding,
    }: {
        references: LinkReferencesType<string>;
        format: ChatFormatType;
        budget: ExpansionBudgetType;
        /** What the padded tables of the document may still take. */
        padding: ExpansionBudgetType;
    },
): string | undefined {
    if (block.kind === "fence" || block.kind === "indented") {
        const code = block.segments.map(({ text }) => text).join("\n");
        const info = block.kind === "fence" ? block.info : "";

        return code === ""
            ? undefined
            : addMarkerLine(block, writeCodeBlock(code, info, format), format);
    }
    if (block.kind === "table") {
        const table = writeTable(block, { references, format, padding });

        return addMarkerLine(block, table, format);
    }

    const content = writeContent(block, references, format);
    if (content.trim() === "") return undefined;
    const quote =
        block.quoteDepth === 0 ? "" : format === "telegram" ? ">" : "> ";
    const first = quote + writeItems(block, format);
    const lines = content.split("\n");
    // Every further line repeats the width of the list marks.
    const width = first.length - quote.length;
    const isIndented = budget.take(width * (lines.length - 1));
    const next = quote + " ".repeat(isIndented ? width : 0);

    return lines
        .map((line, index) => (index === 0 ? first : next) + line)
        .join("\n");
}

/** Writes the list mark above a block that cannot stand after it. */
function addMarkerLine(
    block: MarkdownBlockType,
    written: string,
    format: ChatFormatType,
): string {
    if (!block.items.some(({ isFirst }) => isFirst)) return written;

    return `${writeItems(block, format).trimEnd()}\n${written}`;
}

/** A block of code between three backticks. */
function writeCodeBlock(
    code: string,
    info: string,
    format: ChatFormatType,
): string {
    const language =
        format === "telegram"
            ? info.split(/\s/, 1)[0]!.replace(/[`\\]/g, "")
            : "";

    return `\`\`\`${language}\n${escapeCode(code, format)}\n\`\`\``;
}

/** A table as a code block with aligned columns. */
function writeTable(
    block: MarkdownBlockType & { kind: "table" },
    {
        references,
        format,
        padding,
    }: {
        references: LinkReferencesType<string>;
        format: ChatFormatType;
        padding: ExpansionBudgetType;
    },
): string {
    const plain: InlineOutputType = {
        text: (text) => text,
        code: (content) => content,
        html: (html) => {
            if (isComment(html)) return "";

            return breakExpression.test(html) ? "\n" : html;
        },
        style: () => undefined,
        link: (address, label) => writeLink(address, label, "whatsapp"),
    };
    const [header, ...rows] = [block.header, ...block.rows].map((row) =>
        row.map((cell) =>
            stripInlineMarkdown(cell.text.replaceAll("\\|", "|"), references, {
                output: plain,
            }).trim(),
        ),
    );
    // One wide cell over many rows would pad past the longest string.
    const table = padding.take(measurePadded([header!, ...rows]))
        ? formatTextTable({ header: header!, rows, align: block.align })
        : [header!, ...rows].map((row) => row.join("  ").trimEnd()).join("\n");

    return writeCodeBlock(table, "", format);
}

/** The text of a paragraph, a heading or an HTML block. */
function writeContent(
    block: MarkdownBlockType & { kind: "paragraph" | "heading" | "html" },
    references: LinkReferencesType<string>,
    format: ChatFormatType,
): string {
    if (block.kind === "html") {
        const html = block.segments.map(({ text }) => text).join("\n");

        return removeComments(html)
            .split(blockBreakExpression)
            .map((part) => escapeText(part, format))
            .join("\n")
            .trim();
    }

    const source = joinTextLines(block.segments);
    if (block.kind === "paragraph") {
        return stripInlineMarkdown(source, references, {
            output: createOutput(format, false),
        });
    }

    const heading = stripInlineMarkdown(
        source.replaceAll("\n", " "),
        references,
        { output: createOutput(format, true) },
    );

    // A `<br>` breaks the line, and bold does not reach over it.
    return heading
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line !== "")
        .map((line) => `*${line}*`)
        .join("\n");
}

/** The HTML without its comments. A comment that nothing closes stays. */
function removeComments(html: string): string {
    let result = "";
    let index = 0;
    for (;;) {
        const start = html.indexOf("<!--", index);
        const end = start === -1 ? -1 : html.indexOf("-->", start + 2);
        if (end === -1) return result + html.slice(index);
        result += html.slice(index, start);
        index = end + 3;
    }
}

/** How inline Markdown is written for `format`. */
function createOutput(
    format: ChatFormatType,
    isHeading: boolean,
): InlineOutputType {
    return {
        text: (text) => escapeText(text, format),
        code: (content) => `\`${escapeCode(content, format)}\``,
        html: (html) => {
            if (isComment(html)) return "";

            return breakExpression.test(html) ? "\n" : escapeText(html, format);
        },
        style: (style) => {
            if (style === "italic") return "_";
            if (style === "strike") return "~";

            return isHeading ? undefined : "*";
        },
        link: (address, label) => writeLink(address, label, format),
    };
}

/** Whether an HTML tag in a line is a comment. */
function isComment(html: string): boolean {
    return html.startsWith("<!--");
}

/** The marks around the text of a link. */
function writeLink(
    address: string,
    label: string,
    format: ChatFormatType,
): InlineLinkMarksType {
    const url = decodeMarkdown(address).replaceAll(" ", "%20");
    const shown = escapeText(url, format);
    if (format !== "whatsapp" && schemeExpression.test(url)) {
        if (format === "telegram") {
            const target = url.replace(/[)\\]/g, "\\$&");

            return {
                open: "[",
                close: `](${target})`,
                empty: `${shown}](${target})`,
            };
        }

        const target = escapeText(url, format).replaceAll("|", "%7C");

        return { open: `<${target}|`, close: ">", empty: `${shown}>` };
    }

    const text = decodeMarkdown(label);
    const isTextEnough = url === "" || text === url || `mailto:${text}` === url;
    const suffix = format === "telegram" ? ` \\(${shown}\\)` : ` (${shown})`;

    return { open: "", close: isTextEnough ? "" : suffix, empty: shown };
}

/** How long the rows, the header first, are at most once padded. */
function measurePadded(rows: readonly (readonly string[])[]): number {
    const widths = rows[0]!.map(() => 0);
    for (const row of rows) {
        row.forEach((cell, column) => {
            widths[column] = Math.max(widths[column]!, getDisplayWidth(cell));
        });
    }

    const lineLength = widths.reduce((sum, width) => sum + width + 2, 0);

    return lineLength * (rows.length + 1);
}

/** The list marks of a block, or the indent that stands for them. */
function writeItems(
    { items }: MarkdownBlockType,
    format: ChatFormatType,
): string {
    return items
        .map(({ marker, isFirst }) => {
            const bullet = format === "whatsapp" ? "-" : "•";
            const shown = /\d/.test(marker) ? marker : bullet;
            if (!isFirst) return " ".repeat(shown.length + 1);

            return `${escapeText(shown, format)} `;
        })
        .join("");
}

/** Escapes text so that the app shows it. */
function escapeText(text: string, format: ChatFormatType): string {
    if (format === "telegram") {
        return text.replace(telegramExpression, "\\$&");
    }

    return format === "slack" ? escapeSlack(text) : text;
}

/** Escapes the content of a code span or block. */
function escapeCode(code: string, format: ChatFormatType): string {
    if (format === "telegram") return code.replace(/[`\\]/g, "\\$&");

    return format === "slack" ? escapeSlack(code) : code;
}

/** Writes `&`, `<` and `>` as Slack wants them. */
function escapeSlack(text: string): string {
    return text
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");
}
