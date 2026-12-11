import {
    defaultLocale,
    defaultMinimumCodeLines,
} from "../constants/chunk-defaults.constants.js";
import type { CountTokensType } from "../chunk-text/chunk-text.type.js";
import { countLeadingFits } from "../utils/count-leading-fits.util.js";
import {
    closeFence,
    parseMarkdownBlocks,
    type MarkdownBlockType,
    type MarkdownFenceType,
    type MarkdownLineType,
} from "../utils/parse-markdown-blocks.util.js";
import {
    assertLocale,
    assertOptionsRecord,
    guardCountTokens,
    readCountTokens,
    readLocale,
} from "../utils/resolve-chunk-options.util.js";
import { createTextSegmenters } from "../utils/text-segmenters.util.js";
import { describeReceived, formatExpectedError } from "@sgx4u/internal";

import type {
    TruncateMarkdownToTokensArgumentsType,
    TruncateMarkdownToTokensResultType,
    TruncationMarkerType,
    TruncationOmittedType,
} from "./truncate-markdown-to-tokens.type.js";

export type TruncationStopType = {
    sourceEnd: number;
    body: string;
    reconstructed: boolean;
};

/**
 * Keeps a token-bounded prefix of Markdown and appends one omission marker.
 *
 * Whole blocks are added in order. The first block that does not fit is
 * split once, and nothing after it is kept. A table splits on rows, a fence
 * on lines, and a paragraph, list item, or blockquote on sentences. The
 * result does not end on a heading. When the input already fits, it is
 * returned unchanged.
 *
 * @returns `truncated: false` and the original string when the input already fits.
 * @throws {TypeError} When the options are not an object, `markdown` is not a string, or `countTokens`, `locale`, or `marker` has the wrong type.
 * @throws {RangeError} When `maxTokens` or `minimumCodeLines` is not a positive integer, `locale` is rejected, `countTokens` returns a bad number, or the marker cannot fit in `maxTokens`.
 * @example
 * truncateMarkdownToTokens({ markdown: "", maxTokens: 10 }).truncated;
 * // false
 */
export function truncateMarkdownToTokens(
    truncateArguments: TruncateMarkdownToTokensArgumentsType,
): TruncateMarkdownToTokensResultType {
    const functionName = "truncateMarkdownToTokens";
    assertOptionsRecord(truncateArguments, "options", functionName);
    const markdown = readMarkdown(truncateArguments.markdown, functionName);
    const maxTokens = readPositiveInteger(
        truncateArguments.maxTokens,
        "options.maxTokens",
        functionName,
    );
    const minimumCodeLines = readPositiveInteger(
        truncateArguments.minimumCodeLines === undefined
            ? defaultMinimumCodeLines
            : truncateArguments.minimumCodeLines,
        "options.minimumCodeLines",
        functionName,
    );
    const countTokens = guardCountTokens(
        readCountTokens(truncateArguments.countTokens, functionName, "options"),
        functionName,
        "options.countTokens",
    );
    const locale = readLocale(
        truncateArguments.locale,
        functionName,
        "options",
    );
    assertLocale(locale, functionName, "options.locale");
    const marker = readMarker(truncateArguments.marker, functionName);

    const markdownTokens = countTokens(markdown);
    if (markdownTokens <= maxTokens) {
        return {
            markdown,
            truncated: false,
            omittedBlocks: 0,
            estimatedTokens: markdownTokens,
        };
    }

    const blocks = parseMarkdownBlocks(markdown);
    const segmenter = createTextSegmenters(locale).sentence;
    const stops = buildStops(
        markdown,
        blocks,
        minimumCodeLines,
        segmenter,
        locale,
    );
    const selected = selectStop({
        stops,
        blocks,
        markdown,
        maxTokens,
        countTokens,
        marker,
    });
    const truncated = selected.markdown !== markdown;
    return {
        markdown: selected.markdown,
        truncated,
        omittedBlocks: selected.omittedBlocks,
        estimatedTokens: selected.estimatedTokens,
    };
}

function readMarkdown(value: unknown, functionName: string): string {
    if (typeof value !== "string") {
        throw new TypeError(
            formatExpectedError(
                functionName,
                "options.markdown",
                "a string",
                value,
            ),
        );
    }
    return value;
}

function readPositiveInteger(
    value: unknown,
    parameterName: string,
    functionName: string,
): number {
    if (typeof value === "number" && Number.isInteger(value) && value > 0) {
        return value;
    }
    throw new RangeError(
        formatExpectedError(
            functionName,
            parameterName,
            "a positive integer",
            value,
        ),
    );
}

function readMarker(
    value: unknown,
    functionName: string,
): TruncationMarkerType | null {
    if (value === undefined) return defaultTruncationMarker;
    if (value === null) return null;
    if (typeof value !== "function") {
        throw new TypeError(
            formatExpectedError(
                functionName,
                "options.marker",
                "a function or null",
                value,
            ),
        );
    }
    return value as TruncationMarkerType;
}

/** Exported only so tests can compare `selectStop` with a slower reference. */
export function buildStops(
    markdown: string,
    blocks: readonly MarkdownBlockType[],
    minimumCodeLines: number,
    sentenceSegmenter: Intl.Segmenter,
    locale: string = defaultLocale,
): TruncationStopType[] {
    const stops: TruncationStopType[] = [
        { sourceEnd: 0, body: "", reconstructed: false },
    ];

    if (blocks.length === 0) {
        pushGraphemeStops(stops, markdown, locale);
        return stops;
    }

    for (const block of blocks) {
        if (block.kind === "paragraph") {
            pushSentenceStops(
                stops,
                markdown,
                block.start,
                block.end,
                block.end,
                sentenceSegmenter,
            );
        } else if (block.kind === "list-item" || block.kind === "blockquote") {
            pushContainerStops(
                stops,
                markdown,
                block,
                minimumCodeLines,
                sentenceSegmenter,
            );
        } else if (block.kind === "code-fence") {
            pushFenceStops(stops, markdown, block, minimumCodeLines);
        } else if (block.kind === "table") {
            pushTableStops(stops, markdown, block);
        }
        stops.push({
            sourceEnd: block.end,
            body: markdown.slice(0, block.end),
            reconstructed: false,
        });
    }

    return stops;
}

/** Exported only so tests can compare it with a slower reference. */
export function selectStop(selection: {
    stops: readonly TruncationStopType[];
    blocks: readonly MarkdownBlockType[];
    markdown: string;
    maxTokens: number;
    countTokens: CountTokensType;
    marker: TruncationMarkerType | null;
}): { markdown: string; omittedBlocks: number; estimatedTokens: number } {
    const { stops, blocks, markdown, maxTokens, countTokens, marker } =
        selection;
    // A kept document contains its source prefix, and a longer prefix never
    // counts fewer tokens. So the first stop whose prefix alone is over the
    // budget ends the candidates, and a bisection finds it. Scoring every
    // stop instead costs the whole document per stop.
    const candidateCount = countLeadingFits(
        stops.length,
        (index) =>
            countTokens(
                markdown.slice(
                    0,
                    (stops[index] as TruncationStopType).sourceEnd,
                ),
            ) <= maxTokens,
    );
    let best:
        | {
              sourceEnd: number;
              reconstructed: boolean;
              markdown: string;
              omittedBlocks: number;
              estimatedTokens: number;
          }
        | undefined;

    // Longest cut first: once a stop fits, every shorter one loses to it.
    for (const stop of stops.slice(0, candidateCount).reverse()) {
        if (best !== undefined && stop.sourceEnd < best.sourceEnd) break;
        const includedBlocks = countLeadingFits(
            blocks.length,
            (index) =>
                (blocks[index] as MarkdownBlockType).end <= stop.sourceEnd,
        );
        if (
            isOrphanHeadingStop(stop, blocks, includedBlocks, markdown.length)
        ) {
            continue;
        }
        const omittedBlocks = blocks.length - includedBlocks;
        const omittedTokens = countTokens(markdown.slice(stop.sourceEnd));
        const markerText =
            stop.sourceEnd === markdown.length
                ? ""
                : renderMarker(marker, {
                      blocks: omittedBlocks,
                      tokens: omittedTokens,
                  });
        const combined = joinBodyAndMarker(stop.body, markerText);
        const estimatedTokens = countTokens(combined);
        if (estimatedTokens > maxTokens) continue;
        if (
            best === undefined ||
            stop.sourceEnd > best.sourceEnd ||
            (stop.sourceEnd === best.sourceEnd &&
                !stop.reconstructed &&
                best.reconstructed)
        ) {
            best = {
                sourceEnd: stop.sourceEnd,
                reconstructed: stop.reconstructed,
                markdown: combined,
                omittedBlocks,
                estimatedTokens,
            };
        }
    }

    if (best !== undefined) return best;

    const markerOnly = renderMarker(marker, {
        blocks: blocks.length,
        tokens: countTokens(markdown),
    });
    const markerTokens = countTokens(markerOnly);
    throw new RangeError(
        `truncateMarkdownToTokens: expected "options.marker" to fit within "options.maxTokens", but received marker token count ${markerTokens} and maxTokens ${maxTokens}.`,
    );
}

function defaultTruncationMarker(omitted: TruncationOmittedType): string {
    return `<!-- truncated: ${omitted.blocks} blocks, ~${omitted.tokens} tokens omitted -->`;
}

function pushGraphemeStops(
    stops: TruncationStopType[],
    markdown: string,
    locale: string,
): void {
    const segmenter = new Intl.Segmenter(locale, { granularity: "grapheme" });
    for (const segment of segmenter.segment(markdown)) {
        const sourceEnd = segment.index + segment.segment.length;
        if (sourceEnd <= 0 || sourceEnd >= markdown.length) continue;
        stops.push({
            sourceEnd,
            body: markdown.slice(0, sourceEnd),
            reconstructed: false,
        });
    }
    stops.push({
        sourceEnd: markdown.length,
        body: markdown,
        reconstructed: false,
    });
}

/**
 * Stops at the sentence ends in `[start, end)`. A stop at `blockEnd` is left
 * to the caller, which adds the whole block.
 */
function pushSentenceStops(
    stops: TruncationStopType[],
    markdown: string,
    start: number,
    end: number,
    blockEnd: number,
    sentenceSegmenter: Intl.Segmenter,
): void {
    for (const segment of sentenceSegmenter.segment(
        markdown.slice(start, end),
    )) {
        const sourceEnd = start + segment.index + segment.segment.length;
        if (sourceEnd >= blockEnd) continue;
        stops.push({
            sourceEnd,
            body: markdown.slice(0, sourceEnd),
            reconstructed: false,
        });
    }
}

/**
 * Stops inside a list item or blockquote: sentence ends in its text, and
 * the fence stops of each fence in it, so a cut never leaves a fence open.
 */
function pushContainerStops(
    stops: TruncationStopType[],
    markdown: string,
    block: Extract<MarkdownBlockType, { kind: "list-item" | "blockquote" }>,
    minimumCodeLines: number,
    sentenceSegmenter: Intl.Segmenter,
): void {
    let cursor = block.start;
    for (const fence of block.fences) {
        pushSentenceStops(
            stops,
            markdown,
            cursor,
            fence.start,
            block.end,
            sentenceSegmenter,
        );
        pushFenceStops(stops, markdown, fence, minimumCodeLines);
        if (fence.end < block.end) {
            stops.push({
                sourceEnd: fence.end,
                body: markdown.slice(0, fence.end),
                reconstructed: false,
            });
        }
        cursor = fence.end;
    }
    pushSentenceStops(
        stops,
        markdown,
        cursor,
        block.end,
        block.end,
        sentenceSegmenter,
    );
}

function pushFenceStops(
    stops: TruncationStopType[],
    markdown: string,
    fence: MarkdownFenceType,
    minimumCodeLines: number,
): void {
    const interior = fence.hasClosingFence
        ? fence.lineSpans.slice(1, -1)
        : fence.lineSpans.slice(1);

    for (let count = minimumCodeLines; count <= interior.length; count += 1) {
        const sourceEnd = (interior[count - 1] as MarkdownLineType).end;
        if (sourceEnd >= fence.end) continue;
        stops.push({
            sourceEnd,
            body: closeFence(markdown, fence, markdown.slice(0, sourceEnd)),
            reconstructed: true,
        });
    }
}

function pushTableStops(
    stops: TruncationStopType[],
    markdown: string,
    block: Extract<MarkdownBlockType, { kind: "table" }>,
): void {
    const bodyRows = block.lineSpans.slice(2);
    for (let count = 1; count <= bodyRows.length; count += 1) {
        const row = bodyRows[count - 1] as MarkdownLineType;
        if (row.end >= block.end) continue;
        stops.push({
            sourceEnd: row.end,
            body: markdown.slice(0, row.end),
            reconstructed: false,
        });
    }
}

function isOrphanHeadingStop(
    stop: TruncationStopType,
    blocks: readonly MarkdownBlockType[],
    includedBlocks: number,
    markdownLength: number,
): boolean {
    if (stop.sourceEnd <= 0 || stop.sourceEnd >= markdownLength) return false;
    const lastIncluded = blocks[includedBlocks - 1];
    return (
        lastIncluded !== undefined &&
        lastIncluded.kind === "heading" &&
        lastIncluded.end === stop.sourceEnd
    );
}

function renderMarker(
    marker: TruncationMarkerType | null,
    omitted: TruncationOmittedType,
): string {
    if (marker === null) return "";
    const text = marker(omitted);
    if (typeof text !== "string") {
        throw new TypeError(
            `truncateMarkdownToTokens: expected "options.marker" to return a string, but received ${describeReceived(text)}.`,
        );
    }
    return text;
}

function joinBodyAndMarker(body: string, marker: string): string {
    if (marker.length === 0) return body;
    if (body.length === 0) return marker;
    if (body.endsWith("\n")) return `${body}${marker}`;
    return `${body}\n${marker}`;
}
