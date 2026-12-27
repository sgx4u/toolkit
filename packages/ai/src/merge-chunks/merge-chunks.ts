import { estimateTokenCount } from "../estimate-token-count/estimate-token-count.js";
import type {
    MergeableChunkType,
    MergeChunksArgumentsType,
    MergedChunkType,
} from "./merge-chunks.type.js";

/**
 * Joins chunks of one document that overlap or touch, so a prompt repeats
 * nothing.
 *
 * The chunks may come in any order, and a chunk may repeat another or sit
 * inside one. The result is in document order. Without `text`, only chunks
 * that overlap or whose offsets touch are joined. With the document `text`,
 * two chunks with nothing but whitespace between them also join, because the
 * chunk functions drop that whitespace at a cut, and the joined text is the
 * document's own slice, so the exact whitespace is kept. Without `text`, the
 * joined text is stitched from the chunk texts. `indexes` holds the positions
 * of the input chunks that went into the span, from smallest to largest. An
 * empty list gives `[]`. The input is not changed.
 *
 * Pass chunks whose `start` and `end` are offsets into one document:
 * `chunkText` and `chunkCode` always, and `chunkMarkdown` when `text` is
 * `markdown.slice(start, end)`. A rewritten fence or table of `chunkMarkdown`,
 * a `chunkHtml` chunk written with reopened elements, every `chunkDiff` and
 * `chunkJson` chunk, `chunkTable` (row indexes), `chunkTranscript` (times), and
 * `chunkMessages`, `chunkSegments` and `chunkBySimilarity` (indexes) do not
 * carry those offsets.
 *
 * @returns The joined spans, in document order.
 * @example
 * mergeChunks({
 *     chunks: [
 *         { text: "One two three.", start: 0, end: 14 },
 *         { text: "Four five six.", start: 15, end: 29 },
 *     ],
 *     text: "One two three. Four five six.",
 *     countTokens: (text) => text.trim().split(/\s+/).filter(Boolean).length,
 * })
 * // [{ text: "One two three. Four five six.", start: 0, end: 29, tokenCount: 6, indexes: [0, 1] }]
 * @see {@link chunkText} Splits a text into chunks that this function can join.
 * @see {@link chunkMarkdown} Splits Markdown; pass a chunk whose text is the document slice.
 * @see {@link chunkCode} Splits source code into chunks that this function can join.
 * @see {@link expandChunk} Widens a retrieved chunk into the text around it.
 */
export function mergeChunks({
    chunks,
    text,
    countTokens = estimateTokenCount,
}: MergeChunksArgumentsType): MergedChunkType[] {
    const ordered = chunks
        .map((chunk, index) => ({ chunk, index }))
        .sort(
            (left, right) =>
                left.chunk.start - right.chunk.start ||
                right.chunk.end - left.chunk.end,
        );
    const spans: Omit<MergedChunkType, "tokenCount">[] = [];
    for (const { chunk, index } of ordered) {
        const span = spans.at(-1);
        if (span === undefined || !canJoin(span, chunk, text)) {
            const { start, end } = chunk;
            spans.push({ text: chunk.text, start, end, indexes: [index] });
            continue;
        }

        span.indexes.push(index);
        if (chunk.end <= span.end) continue;
        // With the document, its own slice replaces the text below.
        span.text += chunk.text.slice(Math.max(0, span.end - chunk.start));
        span.end = chunk.end;
    }

    return spans.map(({ text: stitched, start, end, indexes }) => {
        const joined = text === undefined ? stitched : text.slice(start, end);

        return {
            text: joined,
            start,
            end,
            tokenCount: countTokens(joined),
            indexes: indexes.sort((left, right) => left - right),
        };
    });
}

/** Whether nothing, or only whitespace of the document, is between the two. */
function canJoin(
    span: { end: number },
    chunk: MergeableChunkType,
    text: string | undefined,
): boolean {
    if (chunk.start <= span.end) return true;

    return text?.slice(span.end, chunk.start).trim() === "";
}
