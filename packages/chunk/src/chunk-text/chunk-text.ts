import type { ResolvedChunkOptionsType } from "../utils/resolve-chunk-options.util.js";
import {
    assertOptionsRecord,
    resolveChunkOptions,
} from "../utils/resolve-chunk-options.util.js";
import {
    packTextSpans,
    sentenceOverlapStart,
    splitTextToFit,
} from "../utils/split-text.util.js";
import { createTextSegmenters } from "../utils/text-segmenters.util.js";
import { formatExpectedError } from "@sgx4u/internal";

import { isWhitespaceOnly } from "../utils/is-whitespace-only.util.js";
import type { ChunkArgumentsType, ChunkType } from "./chunk-text.type.js";

/**
 * Splits text into token-bounded chunks with source offsets.
 *
 * Each chunk is an exact slice of `text`. Overlap starts on a sentence
 * boundary and stays within `overlapTokens` and `maxTokens`. The input
 * string is not changed.
 *
 * @returns An empty list when `text` is empty or whitespace only.
 * @throws {TypeError} When the options are not an object, `text` is not a string, or `countTokens`, `locale`, or `preset` has the wrong type.
 * @throws {RangeError} When a size is out of range, `locale` is rejected, `countTokens` returns a bad number, or one grapheme exceeds `maxTokens`.
 * @example
 * chunkText({ text: "hello", maxTokens: 10, overlapTokens: 0 })[0]?.tokenCount;
 * // 2
 */
export function chunkText(chunkTextArguments: ChunkArgumentsType): ChunkType[] {
    assertOptionsRecord(chunkTextArguments, "options", "chunkText");
    const resolved = resolveChunkOptions(
        undefined,
        chunkTextArguments,
        "chunkText",
        "options",
    );
    return chunkTextWithOptions(chunkTextArguments.text, resolved);
}

/**
 * Splits `text` with options that were already validated.
 *
 * `createChunker` calls this after merging factory defaults. A direct caller
 * uses `chunkText`.
 */
export function chunkTextWithOptions(
    text: string,
    resolved: ResolvedChunkOptionsType,
): ChunkType[] {
    if (typeof text !== "string") {
        throw new TypeError(
            formatExpectedError(
                resolved.functionName,
                `${resolved.optionPrefix}.text`,
                "a string",
                text,
            ),
        );
    }
    if (isWhitespaceOnly(text)) return [];

    const tokenCount = resolved.countTokens(text);
    if (tokenCount <= resolved.maxTokens) {
        return [
            {
                text,
                index: 0,
                start: 0,
                end: text.length,
                tokenCount,
                headingPath: [],
            },
        ];
    }

    const segmenters = createTextSegmenters(resolved.locale);
    const pieces = splitTextToFit({
        text,
        start: 0,
        end: text.length,
        maxTokens: resolved.maxTokens,
        countTokens: resolved.countTokens,
        segmenters,
        functionName: resolved.functionName,
        optionPrefix: resolved.optionPrefix,
    });
    // A run of spaces too long for one chunk would otherwise be a chunk of
    // its own with nothing in it.
    const packed = packTextSpans({
        text,
        spans: pieces,
        maxTokens: resolved.maxTokens,
        overlapTokens: resolved.overlapTokens,
        countTokens: resolved.countTokens,
    }).filter((span) => !isWhitespaceOnly(text.slice(span.start, span.end)));
    const overlapped = applyOverlap(
        text,
        packed,
        resolved,
        segmenters.sentence,
    );

    return overlapped.map((span, index) => {
        const chunkTextValue = text.slice(span.start, span.end);
        return {
            text: chunkTextValue,
            index,
            start: span.start,
            end: span.end,
            tokenCount: resolved.countTokens(chunkTextValue),
            headingPath: [],
        };
    });
}

function applyOverlap(
    text: string,
    packed: readonly { start: number; end: number }[],
    resolved: ResolvedChunkOptionsType,
    sentenceSegmenter: Intl.Segmenter,
): { start: number; end: number }[] {
    const first = packed[0];
    if (
        resolved.overlapTokens === 0 ||
        packed.length < 2 ||
        first === undefined
    ) {
        return [...packed];
    }

    const overlapped: { start: number; end: number }[] = [first];
    for (let index = 1; index < packed.length; index++) {
        const current = packed[index] as { start: number; end: number };
        const previous = packed[index - 1] as { start: number; end: number };
        const start = sentenceOverlapStart({
            text,
            rangeStart: previous.start,
            contentStart: current.start,
            contentEnd: current.end,
            overlapTokens: resolved.overlapTokens,
            maxTokens: resolved.maxTokens,
            countTokens: resolved.countTokens,
            sentenceSegmenter,
        });
        overlapped.push({ start, end: current.end });
    }
    return overlapped;
}
