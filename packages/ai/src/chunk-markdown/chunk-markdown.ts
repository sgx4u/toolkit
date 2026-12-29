import {
    findAtoms,
    keepTogetherRank,
    listAtoms,
    packAtoms,
    packTextAtoms,
    paragraphRank,
} from "../utils/atoms.util.js";
import type { AtomType } from "../utils/atoms.util.js";
import { readChunkOptions } from "../utils/chunk-options.util.js";
import { parseMarkdownBlocks } from "../utils/markdown-blocks.util.js";
import type { MarkdownBlockType } from "../utils/markdown-blocks.util.js";
import { createFits, trimRange } from "../utils/range.util.js";
import type { RangeType } from "../utils/range.util.js";
import type {
    ChunkMarkdownArgumentsType,
    MarkdownChunkType,
} from "./chunk-markdown.type.js";

/** The lines of a fence or the rows of a table, and what is written before and after some of them: the opening and closing lines, or the header rows. */
type WrapperType = {
    body: RangeType;
    prefix: string;
    suffix: string;
};

/**
 * Splits a Markdown document into chunks of at most `maxTokens` tokens, in
 * order, cutting between blocks where it can.
 *
 * The call takes the document itself, which uses every default, or one
 * arguments object. A document that fits is one chunk, and an empty document or
 * one of only whitespace gives `[]`. Four kinds of top-level block are told
 * apart: a heading (a `#` heading, or one line underlined with `=` or `-` that
 * is at the start of the document or follows a blank line, a heading or a
 * fence), a fenced code block, a table, and text, which is a paragraph, a list
 * or a quote up to the next blank line. A fence or a table inside a quote, or
 * indented four spaces or more, is part of the text around it. One indented up
 * to three spaces is a block of its own, also under a list item. A line of
 * dashes under a list item, a quote or a line that opens with HTML, such as a
 * comment or `<div>`, is not the underline of a heading.
 *
 * A chunk prefers to start at a heading, and a higher-level heading is a better
 * place than a lower-level one. A heading stays with the block after it: a
 * chunk does not end with a heading when it can end before it, and text under a
 * heading is cut so its first piece fits beside the heading. A fence or a table
 * that fits is never cut, so a heading can stand alone before one. A block of
 * text or a heading that does not fit alone is cut like `chunkText` cuts text:
 * at a line break, a sentence, a word, then a character.
 *
 * A fence that does not fit alone becomes chunks of its own, cut on lines, and
 * inside a line only when one line does not fit. Each of those chunks is a
 * complete fence: the opening fence line, the lines with their blank lines, and
 * the closing marker. A table that does not fit alone becomes chunks of its
 * own, cut on rows, and inside a row only when one row does not fit. Each
 * starts with the table's header row and separator row. For these chunks,
 * `text` is longer than `input.slice(start, end)`: `start` and `end` mark the
 * lines or rows the chunk holds in the input. They are never joined with the
 * blocks around them, they repeat nothing from the chunk before, and the chunk
 * after them repeats nothing from them. The headings right before such a fence
 * or table are a chunk of their own. A fence or a table with no lines or rows,
 * or one where a single character does not fit beside its opening and closing
 * lines or its header rows, is cut like text instead. For every other chunk,
 * `text` is `input.slice(start, end)`.
 *
 * With `overlapTokens` above 0, a chunk starts by repeating the end of the
 * chunk before it, as in `chunkText`, except across a split fence or table.
 * With `overlapTokens: 0` nothing is repeated. `tokenCount` is
 * `countTokens(text)`. The input is not changed.
 *
 * `headingPath` holds the titles of the headings in force where the chunk
 * starts, outermost first: a heading replaces every heading of its own level
 * or deeper. A chunk that starts with a heading has that heading as the last
 * title.
 *
 * @returns The chunks, in the order of the document.
 * @throws {@link RangeError} When `maxTokens` is not a positive integer.
 * @throws {@link RangeError} When `overlapTokens` is not a non-negative integer below `maxTokens`.
 * @throws {@link RangeError} When one character, with the indent of its line, counts more than `maxTokens`.
 * @throws {@link RangeError} The engine's own error, when `locale` is not a language tag it accepts and the text has to be cut into sentences, words or characters.
 * @decision A `maxTokens` too small for one character throws instead of returning a chunk above the limit, because callers rely on the limit.
 * @decision A fence or a table that does not fit becomes chunks of its own, joined with nothing around them and repeating nothing from the chunk before, so each one is a complete fence or table.
 * @example
 * chunkMarkdown({ markdown: "# Guide\n\nOne two.\n\n## Setup\n\nThree four.", maxTokens: 4, overlapTokens: 0, countTokens: (text) => text.split(/\s+/).length })
 * // [{ text: "# Guide\n\nOne two.", start: 0, end: 17, tokenCount: 4, headingPath: ["Guide"] }, { text: "## Setup\n\nThree four.", start: 19, end: 40, tokenCount: 4, headingPath: ["Guide", "Setup"] }]
 * @example
 * chunkMarkdown({ markdown: "```js\na\nb\nc\n```", maxTokens: 4, overlapTokens: 0, countTokens: (text) => text.split(/\s+/).length })
 * // [{ text: "```js\na\nb\n```", start: 6, end: 9, tokenCount: 4, headingPath: [] }, { text: "```js\nc\n```", start: 10, end: 11, tokenCount: 3, headingPath: [] }]
 * @see {@link chunkText} Splits plain text, which has no blocks.
 * @see {@link chunkCode} Splits source code at blank lines and indentation.
 * @see {@link chunkHtml} Splits HTML between block elements.
 * @see {@link truncateMarkdownToTokens} Keeps only the start of a Markdown document, cut to a token limit.
 * @see {@link chunkTable} Splits tabular data and repeats the header on every chunk.
 * @see {@link mergeChunks} Joins chunks of one document that overlap or touch.
 * @see {@link expandChunk} Widens a retrieved chunk into the text around it.
 */
export function chunkMarkdown(
    input: string | ChunkMarkdownArgumentsType,
): MarkdownChunkType[] {
    const { markdown, ...options } =
        typeof input === "string" ? { markdown: input } : input;
    const { maxTokens, overlapTokens, countTokens, locale } = readChunkOptions(
        "chunkMarkdown",
        options,
    );
    const blocks = parseMarkdownBlocks(markdown);
    const headingPaths = listHeadingPaths(blocks);
    const fits = createFits(markdown, countTokens, maxTokens);
    const chunks: MarkdownChunkType[] = [];
    let run: AtomType[] = [];
    // How many atoms at the end of the run belong to headings.
    let headingAtomCount = 0;
    // Where the last of those headings starts.
    let headingStart = 0;
    // The block the last packed chunk starts in.
    let blockIndex = 0;

    for (const [index, block] of blocks.entries()) {
        const wrapper = fits(block) ? undefined : readWrapper(markdown, block);
        // The parts of a fence or a table that must be split. There are none
        // when one character does not fit beside the opening and closing
        // lines or the header rows; the block is then cut like text.
        const parts =
            wrapper &&
            findAtoms({
                text: markdown,
                range: wrapper.body,
                rank: paragraphRank,
                fits: (span) =>
                    writePart(wrapper, span).tokenCount <= maxTokens,
                locale,
            });
        if (wrapper !== undefined && parts !== undefined) {
            // The headings right before the block start a chunk of their own,
            // so no chunk ends with a heading whose block comes later.
            const headings = run.splice(run.length - headingAtomCount);
            flushRun();
            run = headings;
            flushRun();
            const spans = packAtoms({
                atoms: parts,
                fits: (span) =>
                    writePart(wrapper, span).tokenCount <= maxTokens,
            });
            for (const span of spans) {
                chunks.push({
                    ...writePart(wrapper, span),
                    headingPath: [...headingPaths[index]!],
                });
            }

            headingAtomCount = 0;
            continue;
        }

        const range = trimRange(markdown, block);
        const atoms =
            // Text under a heading is cut so its first piece fits beside the
            // heading: a piece that starts the block is measured from the
            // heading, the last of several in a row, as a chunk may end
            // between two headings. When nothing fits beside it, it is cut alone.
            (headingAtomCount > 0 &&
                block.kind === "text" &&
                findAtoms({
                    text: markdown,
                    range,
                    rank: keepTogetherRank,
                    fits: (span) =>
                        fits(
                            span.start === range.start
                                ? { start: headingStart, end: span.end }
                                : span,
                        ),
                    locale,
                })) ||
            listAtoms({
                text: markdown,
                range,
                // Only a block that is not a heading is glued to the heading
                // before it, so a chunk can still end between two headings in
                // a row.
                rank:
                    headingAtomCount > 0 && block.kind !== "heading"
                        ? keepTogetherRank
                        : rankBlock(block),
                fits,
                locale,
                functionName: "chunkMarkdown",
                maxTokens,
            });
        // The blank lines after the block belong to its last atom, so the atoms of a run leave no gaps.
        atoms.at(-1)!.end = block.end;
        for (const atom of atoms) run.push(atom);
        if (block.kind === "heading") {
            headingAtomCount += atoms.length;
            headingStart = range.start;
        } else {
            headingAtomCount = 0;
        }
    }

    flushRun();

    return chunks;

    /** Packs the atoms collected so far into chunks and starts a new run. */
    function flushRun(): void {
        const spans = packTextAtoms({
            text: markdown,
            atoms: run,
            fits,
            countTokens,
            overlapTokens,
        });
        for (const span of spans) {
            const { start, end } = trimRange(markdown, span);
            const text = markdown.slice(start, end);
            // Chunks come in order, so the search goes on from the last block.
            while ((blocks[blockIndex + 1]?.start ?? Infinity) <= start) {
                blockIndex += 1;
            }

            chunks.push({
                text,
                start,
                end,
                tokenCount: countTokens(text),
                headingPath: [...headingPaths[blockIndex]!],
            });
        }

        run = [];
    }

    /** Writes some lines of a fence or rows of a table as a chunk with the wrapper around them. */
    function writePart(
        { prefix, suffix }: WrapperType,
        span: RangeType,
    ): Omit<MarkdownChunkType, "headingPath"> {
        const slice = markdown.slice(span.start, span.end);
        // The lines of a fence are kept as written, up to their last line
        // break. The rows of a table end the chunk, so they lose the
        // whitespace at their end like any other chunk.
        const lines =
            suffix === ""
                ? slice.trimEnd()
                : slice.replace(/(?:\r\n|\r|\n)$/, "");
        const text = prefix + lines + suffix;

        return {
            text,
            start: span.start,
            end: span.start + lines.length,
            tokenCount: countTokens(text),
        };
    }
}

/** Lists, for each block, the titles of the headings in force at its start, outermost first. */
function listHeadingPaths(blocks: readonly MarkdownBlockType[]): string[][] {
    const stack: { level: number; title: string }[] = [];

    return blocks.map((block) => {
        if (block.kind === "heading") {
            while ((stack.at(-1)?.level ?? 0) >= block.level!) stack.pop();
            stack.push({ level: block.level!, title: block.title! });
        }

        return stack.map(({ title }) => title);
    });
}

/**
 * Reads the lines of a fence or the rows of a table, with their blank lines,
 * and what to write around some of them to make a complete fence or table.
 * It is `undefined` for any other block, and for a fence or a table that
 * holds no text.
 */
function readWrapper(
    markdown: string,
    block: MarkdownBlockType,
): WrapperType | undefined {
    if (block.bodyStart === undefined || block.bodyEnd === undefined) {
        return undefined;
    }

    const body = { start: block.bodyStart, end: block.bodyEnd };
    if (markdown.slice(body.start, body.end).trim() === "") return undefined;

    return {
        body,
        prefix: markdown.slice(block.start, block.bodyStart),
        suffix: block.closing === undefined ? "" : `\n${block.closing}`,
    };
}

/** Ranks the start of a block as a place to cut: `#` is 10 and `######` is 5, above any other block. */
function rankBlock(block: MarkdownBlockType): number {
    return block.kind === "heading" ? 11 - block.level! : paragraphRank;
}
