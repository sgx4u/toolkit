import { estimateTokenCount } from "../estimate-token-count/estimate-token-count.js";
import { assertMaxTokens } from "../utils/chunk-options.util.js";
import { findLastFit } from "../utils/last-fit.util.js";
import { parseMarkdownBlocks } from "../utils/markdown-blocks.util.js";
import type { MarkdownBlockType } from "../utils/markdown-blocks.util.js";
import type {
    TruncateMarkdownToTokensArgumentsType,
    TruncateMarkdownToTokensResultType,
    TruncationOmittedType,
} from "./truncate-markdown-to-tokens.type.js";

/** A blank line, or a quote line with nothing after its marks. */
const emptyLinePattern = /^[ \t>]*$/;
/** The start of a list item, also inside a quote. */
const listItemPattern = /^[ \t>]*(?:[-+*]|\d{1,9}[.)])(?:[ \t]|$)/;
/** The start of a quote line. */
const quotePattern = /^ {0,3}>/;

/**
 * Shortens a Markdown document to a token limit by keeping its start and adding
 * a note.
 *
 * A document that fits is returned unchanged. One that fits once the whitespace
 * at its end is removed is returned without that whitespace and without a
 * marker, because no block is left out. Otherwise the result keeps as many
 * whole top-level blocks from the start as fit together with the marker. A
 * block is a heading, a fenced code block, a table, or text up to the next
 * blank line. When the first block that does not fit is text, the sentences of
 * it that still fit are kept too, short of the whole block: the whole block was
 * tried first, with a marker that counts one block fewer. No sentence cut lands
 * inside an HTML comment that opens at the left margin. A single line break
 * inside a paragraph, a list item or a quote does not end a sentence. A line
 * break before a list item or the first line of a quote does, and so does a
 * hard break: two spaces or a backslash at the end of a line. A fence, a table
 * or a heading that does not fit is left out whole. The kept part never ends
 * with a heading whose content was left out. The result is the kept part, a
 * blank line written as two line feeds, and the marker, or the marker alone
 * when nothing is kept, or the kept part alone when the marker is `""`. The
 * input is not mutated.
 *
 * @throws {@link RangeError} When `maxTokens` is not a positive integer.
 * @throws {@link RangeError} When `maxTokens` is below the token count of the marker alone.
 * @throws {@link RangeError} The engine's own error, when `locale` is not a language tag it accepts and a text block has to be cut into sentences.
 * @decision The token number given to the marker is the document's count minus the kept part's, which needs no count of the part left out.
 * @example
 * const countTokens = (text: string) => text.trim().split(/\s+/).length;
 * const markdown = "# A\n\nOne two.\n\nThree four.";
 * truncateMarkdownToTokens({ markdown, maxTokens: 5, countTokens, marker: () => "[cut]" }).markdown // "# A\n\nOne two.\n\n[cut]"
 * truncateMarkdownToTokens({ markdown, maxTokens: 6, countTokens }).truncated // false
 * @see {@link chunkMarkdown} Splits a document into chunks instead of cutting it.
 * @see {@link truncateTextToTokens} Shortens plain text, where no line is read as Markdown.
 */
export function truncateMarkdownToTokens({
    markdown,
    maxTokens,
    countTokens = estimateTokenCount,
    locale = "en",
    marker = writeDefaultMarker,
}: TruncateMarkdownToTokensArgumentsType): TruncateMarkdownToTokensResultType {
    assertMaxTokens("truncateMarkdownToTokens", maxTokens);
    const totalTokens = countTokens(markdown);
    if (totalTokens <= maxTokens) {
        return {
            markdown,
            truncated: false,
            omittedBlocks: 0,
            tokenCount: totalTokens,
        };
    }

    const trimmed = markdown.trimEnd();
    const trimmedTokens = countTokens(trimmed);
    if (trimmedTokens <= maxTokens) {
        return {
            markdown: trimmed,
            truncated: true,
            omittedBlocks: 0,
            tokenCount: trimmedTokens,
        };
    }

    const blocks = parseMarkdownBlocks(markdown);
    const build = (keptEnd: number, omittedBlocks: number): string => {
        const kept = markdown.slice(0, keptEnd).trimEnd();
        const note = marker({
            blocks: omittedBlocks,
            tokens: totalTokens - countTokens(kept),
        });

        return kept !== "" && note !== "" ? `${kept}\n\n${note}` : kept + note;
    };
    const fits = (keptEnd: number, omittedBlocks: number): boolean =>
        countTokens(build(keptEnd, omittedBlocks)) <= maxTokens;

    if (!fits(0, blocks.length)) {
        throw new RangeError(
            `truncateMarkdownToTokens: maxTokens must be at least the token count of the marker, received ${maxTokens}`,
        );
    }

    let keptCount = findLastFit(0, blocks.length - 1, (count) =>
        fits(blocks[count - 1]!.end, blocks.length - count),
    );

    let keptEnd = findPartialTextEnd(
        markdown,
        blocks[keptCount],
        locale,
        (end) => fits(end, blocks.length - keptCount),
    );
    if (keptEnd === undefined) {
        // A heading with nothing under it says nothing, so it goes too.
        while (keptCount > 0 && blocks[keptCount - 1]!.kind === "heading") {
            keptCount -= 1;
        }

        keptEnd = blocks[keptCount - 1]?.end ?? 0;
    }

    const result = build(keptEnd, blocks.length - keptCount);

    return {
        markdown: result,
        truncated: true,
        omittedBlocks: blocks.length - keptCount,
        tokenCount: countTokens(result),
    };
}

/** Writes the default note: an HTML comment with the omitted block and token counts. */
function writeDefaultMarker(omitted: TruncationOmittedType): string {
    const noun = omitted.blocks === 1 ? "block" : "blocks";

    return `<!-- truncated: ${omitted.blocks} ${noun}, ~${omitted.tokens} tokens omitted -->`;
}

/** Finds where the leading sentences of a text block that still fit end, short of the whole block, or `undefined` when no sentence fits or the block is not text. */
function findPartialTextEnd(
    markdown: string,
    block: MarkdownBlockType | undefined,
    locale: string,
    fits: (end: number) => boolean,
): number | undefined {
    if (block?.kind !== "text") return undefined;

    const source = markdown.slice(block.start, block.end);
    const comments = listComments(source);
    // A cut inside a comment would leave it open, over the marker and whatever
    // follows it.
    const ends = [
        ...new Intl.Segmenter(locale, { granularity: "sentence" }).segment(
            unwrapLines(source),
        ),
    ]
        .map(({ index, segment }) => index + segment.length)
        .filter((end) =>
            comments.every(
                (comment) => end <= comment.start || end >= comment.end,
            ),
        )
        .map((end) => block.start + end);
    // A cut after the block's last sentence would keep the whole block. That
    // was tried as a whole block, with a marker that counts one block fewer,
    // and did not fit. Keeping it here would also report a block that is in
    // the result as left out.
    const count = findLastFit(
        0,
        ends.length,
        (candidate) =>
            markdown.slice(ends[candidate - 1], block.end).trim() !== "" &&
            fits(ends[candidate - 1]!),
    );

    return ends[count - 1];
}

/** Lists where the HTML comments that open at the left margin start and end. */
function listComments(text: string): { start: number; end: number }[] {
    return [...text.matchAll(/(?<![^\r\n]) {0,3}<!--/g)].map((match) => {
        // From the dashes of the opening, because `<!-->` is a whole comment.
        const closing = text.indexOf(
            "-->",
            text.indexOf("<!--", match.index) + 2,
        );

        return {
            start: match.index,
            end: closing === -1 ? text.length + 1 : closing + 3,
        };
    });
}

/**
 * Replaces the line breaks that Markdown reads as a space, so a sentence
 * splitter does not end a sentence there. The result has the length of the
 * input, so positions in it are positions in the input. The dot of a list
 * number is replaced too, so the number is not a sentence of its own. A block
 * of indented code keeps every line break.
 *
 * @example
 * unwrapLines("Do not\ndelete it.") // "Do not delete it."
 */
function unwrapLines(text: string): string {
    if (/^(?: {4}|\t)/.test(text)) return text;

    return text
        .replace(/^([ \t>]*\d{1,9})\.(?=[ \t])/gm, "$1,")
        .replace(/\r\n|\r|\n/g, (lineBreak: string, index: number) =>
            isSoftBreak(text, index, index + lineBreak.length)
                ? " ".repeat(lineBreak.length)
                : lineBreak,
        );
}

/**
 * Tells whether the line break from `start` to `end` only wraps a line: it is
 * no hard break, and the lines around it belong to one paragraph, list item or
 * quote.
 */
function isSoftBreak(text: string, start: number, end: number): boolean {
    let lineStart = start;
    while (lineStart > 0 && !"\r\n".includes(text[lineStart - 1]!)) {
        lineStart -= 1;
    }

    let lineEnd = end;
    while (lineEnd < text.length && !"\r\n".includes(text[lineEnd]!)) {
        lineEnd += 1;
    }

    const line = text.slice(lineStart, start);
    const next = text.slice(end, lineEnd);

    return !(
        line.endsWith("  ") ||
        line.endsWith("\\") ||
        emptyLinePattern.test(line) ||
        emptyLinePattern.test(next) ||
        listItemPattern.test(next) ||
        (quotePattern.test(next) && !quotePattern.test(line))
    );
}
