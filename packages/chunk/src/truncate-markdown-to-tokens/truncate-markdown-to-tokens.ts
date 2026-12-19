import { estimateTokenCount } from "../estimate-token-count/estimate-token-count.js";
import { assertMaxTokens } from "../utils/chunk-options.util.js";
import {
    parseMarkdownBlocks,
    type MarkdownBlockType,
} from "../utils/markdown-blocks.util.js";
import type {
    TruncateMarkdownToTokensArgumentsType,
    TruncateMarkdownToTokensResultType,
    TruncationOmittedType,
} from "./truncate-markdown-to-tokens.type.js";

/**
 * Shortens a Markdown document to a token limit by keeping its start and adding a note.
 *
 * A document that fits is returned unchanged. One that fits once the
 * whitespace at its end is removed is returned without that whitespace and
 * without a marker, because no block is left out. Otherwise the result keeps as
 * many whole top-level blocks from the start as fit together with the marker.
 * A block is a heading, a fenced code block, a table, or text up to the next
 * blank line. When the first block that does not fit is text, the sentences of
 * it that still fit are kept too, short of the whole block: the whole block
 * was tried first, with a marker that counts one block fewer. A fence, a table
 * or a heading that does not
 * fit is left out whole. The kept part never ends with a heading whose content
 * was left out. The result is the kept part, a blank line written as two line
 * feeds, and the marker, or
 * the marker alone when nothing is kept, or the kept part alone when the marker
 * is `""`. The input is not mutated.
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
 * @see {@link estimateTokenCount} The token counter used when `countTokens` is not passed.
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

    let keptCount = 0;
    while (
        keptCount < blocks.length - 1 &&
        fits(blocks[keptCount]!.end, blocks.length - keptCount - 1)
    ) {
        keptCount += 1;
    }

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
    return `<!-- truncated: ${omitted.blocks} blocks, ~${omitted.tokens} tokens omitted -->`;
}

/** Finds where the leading sentences of a text block that still fit end, short of the whole block, or `undefined` when no sentence fits or the block is not text. */
function findPartialTextEnd(
    markdown: string,
    block: MarkdownBlockType | undefined,
    locale: string,
    fits: (end: number) => boolean,
): number | undefined {
    if (block?.kind !== "text") return undefined;

    let partialEnd: number | undefined;
    const sentences = new Intl.Segmenter(locale, {
        granularity: "sentence",
    }).segment(markdown.slice(block.start, block.end));
    for (const { index, segment } of sentences) {
        const end = block.start + index + segment.length;
        // A cut after the block's last sentence would keep the whole block.
        // That was tried as a whole block, with a marker that counts one
        // block fewer, and did not fit. Keeping it here would also report a
        // block that is in the result as left out.
        if (markdown.slice(end, block.end).trim() === "" || !fits(end)) break;
        partialEnd = end;
    }

    return partialEnd;
}
