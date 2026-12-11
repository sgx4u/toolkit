import {
    defaultLocale,
    defaultMinimumCodeLines,
} from "../constants/chunk-defaults.constants.js";
import { estimateTokenCount } from "../estimate-token-count/estimate-token-count.js";
import type { CountTokensType } from "../chunk-text/chunk-text.type.js";
import {
    closeFence,
    parseMarkdownBlocks,
    type MarkdownBlockType,
    type MarkdownLineType,
} from "../utils/parse-markdown-blocks.util.js";
import {
    assertLocale,
    assertOptionsRecord,
    guardCountTokens,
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
        readCountTokens(truncateArguments.countTokens, functionName),
        functionName,
        "options.countTokens",
    );
    const locale = readLocale(truncateArguments.locale, functionName);
    const marker = readMarker(truncateArguments.marker, functionName);

    if (countTokens(markdown) <= maxTokens) {
        return {
            markdown,
            truncated: false,
            omittedBlocks: 0,
            estimatedTokens: countTokens(markdown),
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

function readCountTokens(
    value: unknown,
    functionName: string,
): CountTokensType {
    if (value === undefined) return estimateTokenCount;
    if (typeof value !== "function") {
        throw new TypeError(
            formatExpectedError(
                functionName,
                "options.countTokens",
                "a function",
                value,
            ),
        );
    }
    return value as CountTokensType;
}

function readLocale(value: unknown, functionName: string): string {
    if (value === undefined) return defaultLocale;
    if (typeof value !== "string") {
        throw new TypeError(
            formatExpectedError(
                functionName,
                "options.locale",
                "a string",
                value,
            ),
        );
    }
    assertLocale(value, functionName, "options.locale");
    return value;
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
        if (
            block.kind === "paragraph" ||
            block.kind === "list-item" ||
            block.kind === "blockquote"
        ) {
            pushSentenceStops(stops, markdown, block, sentenceSegmenter);
        } else if (block.kind === "code-fence") {
            pushFenceStops(stops, markdown, block, minimumCodeLines);
        } else if (block.kind === "table") {
            pushTableStops(stops, markdown, block);
        }
        pushStop(stops, {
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
    const candidateCount = countLeadingMatches(
        stops,
        (stop) => countTokens(markdown.slice(0, stop.sourceEnd)) <= maxTokens,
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
        const includedBlocks = countLeadingMatches(
            blocks,
            (block) => block.end <= stop.sourceEnd,
        );
        if (
            isOrphanHeadingStop(stop, blocks, includedBlocks, markdown.length)
        ) {
            continue;
        }
        const omittedBlocks = blocks.length - includedBlocks;
        const omittedTokens = countTokens(markdown.slice(stop.sourceEnd));
        const markerText =
            stop.body === markdown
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
        pushStop(stops, {
            sourceEnd,
            body: markdown.slice(0, sourceEnd),
            reconstructed: false,
        });
    }
    pushStop(stops, {
        sourceEnd: markdown.length,
        body: markdown,
        reconstructed: false,
    });
}

function pushSentenceStops(
    stops: TruncationStopType[],
    markdown: string,
    block: MarkdownBlockType,
    sentenceSegmenter: Intl.Segmenter,
): void {
    const slice = markdown.slice(block.start, block.end);
    for (const segment of sentenceSegmenter.segment(slice)) {
        const sourceEnd = block.start + segment.index + segment.segment.length;
        if (sourceEnd <= block.start || sourceEnd >= block.end) continue;
        pushStop(stops, {
            sourceEnd,
            body: markdown.slice(0, sourceEnd),
            reconstructed: false,
        });
    }
}

function pushFenceStops(
    stops: TruncationStopType[],
    markdown: string,
    block: Extract<MarkdownBlockType, { kind: "code-fence" }>,
    minimumCodeLines: number,
): void {
    const interior = block.hasClosingFence
        ? block.lineSpans.slice(1, -1)
        : block.lineSpans.slice(1);
    if (interior.length < minimumCodeLines) return;

    for (let count = minimumCodeLines; count <= interior.length; count += 1) {
        const lastLine = interior[count - 1] as MarkdownLineType;
        const sourceEnd = lastLine.end;
        if (sourceEnd >= block.end) continue;
        const prefix = markdown.slice(0, sourceEnd);
        pushStop(stops, {
            sourceEnd,
            body: closeFence(markdown, block, prefix),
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
        pushStop(stops, {
            sourceEnd: row.end,
            body: markdown.slice(0, row.end),
            reconstructed: false,
        });
    }
}

function pushStop(stops: TruncationStopType[], stop: TruncationStopType): void {
    stops.push(stop);
}

/**
 * Counts the leading items that match, by bisection. `matches` must hold for
 * some number of items from the start and fail for every item after them.
 */
function countLeadingMatches<Item>(
    items: readonly Item[],
    matches: (item: Item) => boolean,
): number {
    let matchCount = 0;
    let firstMissIndex = items.length;
    while (matchCount < firstMissIndex) {
        const middleIndex = Math.floor((matchCount + firstMissIndex) / 2);
        if (matches(items[middleIndex] as Item)) {
            matchCount = middleIndex + 1;
        } else {
            firstMissIndex = middleIndex;
        }
    }
    return matchCount;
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
