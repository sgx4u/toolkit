import { parseSubtitles } from "@sgx4u/data-format";
import { readChunkOptions } from "../utils/chunk-options.util.js";
import { chunkTexts } from "../utils/segments.util.js";
import type {
    ChunkTranscriptArgumentsType,
    TranscriptChunkType,
} from "./chunk-transcript.type.js";

/**
 * Splits SRT or WebVTT subtitle text into chunks of at most `maxTokens`
 * tokens, on cue boundaries.
 *
 * A transcript that fits is one chunk. An empty transcript, or one with no
 * cues, gives `[]`. `start` and `end` are times in milliseconds. Cue settings
 * after the timestamps and inline tags are removed, and `<br>` is a line break.
 * A line of timestamps starts a new cue, with or without a blank line before
 * it; without one, a line before it that holds the next cue number is left out
 * of the text. In SRT, text after an empty line inside a cue stays in that cue;
 * in WebVTT, an empty line ends the cue, and `NOTE`, `STYLE` and `REGION`
 * blocks are skipped. Text is WebVTT when it starts with `WEBVTT`. Milliseconds
 * may use a comma or a dot, lines may end with CRLF, and a leading BOM is
 * ignored. Speakers come from WebVTT `<v Name>` tags. A `Name:` prefix is not
 * read as a speaker.
 *
 * With `overlapTokens` above 0, a chunk starts by repeating whole cues from the
 * end of the chunk before it, or whole lines or sentences of a cue that was
 * split. A cue whose text alone counts more than `maxTokens` is split as
 * `chunkText` splits text, and a chunk that holds a part of a cue has the times
 * and speakers of that cue. The input is not changed.
 *
 * @returns The chunks, in the order of the cues.
 * @throws {@link RangeError} When `maxTokens` is not a positive integer.
 * @throws {@link RangeError} When `overlapTokens` is not a non-negative integer below `maxTokens`.
 * @throws {@link RangeError} When one character of a cue, with the indent of its line, counts more than `maxTokens`.
 * @throws {@link RangeError} The engine's own error, when `locale` is not a language tag it accepts and a cue has to be cut into sentences, words or characters.
 * @example
 * chunkTranscript({
 *     transcript: "1\n00:00:00,000 --> 00:00:01,000\nHello there.\n\n2\n00:00:01,000 --> 00:00:02,000\nNext cue.",
 *     maxTokens: 3,
 *     overlapTokens: 0,
 *     countTokens: (text) => text.trim().split(/\s+/).filter(Boolean).length,
 * })
 * // [{ text: "Hello there.", start: 0, end: 1000, tokenCount: 2, speakers: [] }, { text: "Next cue.", start: 1000, end: 2000, tokenCount: 2, speakers: [] }]
 * @see {@link chunkText} Splits a cue that does not fit, and plain text.
 * @see {@link chunkSegments} Splits segments you have already read, such as a transcript in another format.
 * @see {@link chunkTable} Splits tabular data into chunks.
 */
export function chunkTranscript(
    input: ChunkTranscriptArgumentsType,
): TranscriptChunkType[] {
    const options = readChunkOptions("chunkTranscript", input);
    const cues = parseSubtitles(input.transcript);
    if (cues.length === 0) return [];

    return chunkTexts({
        texts: cues.map((cue) => cue.text),
        options,
        functionName: "chunkTranscript",
    }).map(({ text, tokenCount, first, last }) => {
        const chunkCues = cues.slice(first, last + 1);

        return {
            text,
            start: chunkCues[0]!.start,
            end: chunkCues.at(-1)!.end,
            tokenCount,
            speakers: [
                ...new Set(
                    chunkCues.flatMap(
                        ({ speaker, speakers = [] }) => speaker ?? speakers,
                    ),
                ),
            ],
        };
    });
}
