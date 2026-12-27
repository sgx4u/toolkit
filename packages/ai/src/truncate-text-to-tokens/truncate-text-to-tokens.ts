import { estimateTokenCount } from "../estimate-token-count/estimate-token-count.js";
import { findFittingEnd, findFittingStart } from "../utils/atoms.util.js";
import { assertMaxTokens } from "../utils/chunk-options.util.js";
import type {
    TextTruncationOmittedType,
    TruncateTextToTokensArgumentsType,
    TruncateTextToTokensResultType,
} from "./truncate-text-to-tokens.type.js";

/**
 * Shortens a text to a token limit by keeping its start, its end, or both,
 * and adding a note.
 *
 * A text that fits is returned unchanged. With `keep: "start"`, one that fits
 * once the whitespace at its end is removed is returned without that whitespace
 * and without a marker, because no text is left out. With `keep: "end"` or
 * `"both"` the same holds for a text that fits once the whitespace around it is
 * removed. Otherwise the result keeps the chosen part of the text that fits
 * together with the marker, cut at the largest natural boundary: whole
 * paragraphs first, then whole lines of the paragraph that does not fit, then
 * its whole sentences and whole words. A word is cut between characters only
 * when no whole word fits: the first word of a kept start, or the last word of
 * a kept end. With `keep: "both"` this holds for each part in its own share of
 * the limit, so a long word at one end is cut in place of leaving that end out.
 *
 * With `keep: "start"` the result is the kept part without the whitespace at
 * its end, a blank line written as two line feeds, and the marker. With
 * `keep: "end"` the marker comes first, then a blank line, then the kept end
 * without the whitespace around it. With `keep: "both"` a start and an end
 * of about equal token size are kept, with the marker between them, and the
 * two parts never overlap. The marker alone is returned when nothing is kept,
 * and the kept part alone when the marker is `""`. The input is not mutated.
 *
 * @throws {@link RangeError} When `maxTokens` is not a positive integer.
 * @throws {@link RangeError} When `maxTokens` is below the token count of the marker alone.
 * @throws {@link RangeError} The engine's own error, when `locale` is not a language tag it accepts and a line has to be cut into sentences.
 * @decision A cut never lands inside a word, except when no whole word fits: then the first word of a kept start, or the last word of a kept end, is cut between characters. Going down to characters after a kept word would end most results mid-word, wherever a few more characters happen to fit.
 * @decision The default marker is plain text in square brackets and its callback gets only the omitted token count, because a plain text has no blocks to count and no comment syntax.
 * @example
 * const countTokens = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;
 * const text = "One two.\n\nThree four. Five six.";
 * truncateTextToTokens({ text, maxTokens: 5, countTokens, marker: () => "[cut]" }).text // "One two.\n\nThree four.\n\n[cut]"
 * truncateTextToTokens({ text, maxTokens: 4, countTokens, marker: () => "[cut]" }).text // "One two.\n\nThree\n\n[cut]"
 * truncateTextToTokens({ text, maxTokens: 6, countTokens }).truncated // false
 * @example
 * const countTokens = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;
 * truncateTextToTokens({ text: "One two. Three four. Five six.", maxTokens: 3, countTokens, marker: () => "[cut]", keep: "end" }).text
 * // "[cut]\n\nFive six."
 * @see {@link truncateMarkdownToTokens} Shortens a Markdown document and keeps its blocks whole.
 * @see {@link truncateDiffToTokens} Shortens a diff and shares the room between its files.
 * @see {@link truncateMessagesToTokens} Fits a chat history to a token limit.
 * @see {@link truncateJsonToTokens} Shortens a JSON value to valid JSON text.
 * @see {@link chunkText} Splits a text into chunks instead of cutting it.
 */
export function truncateTextToTokens({
    text,
    maxTokens,
    countTokens = estimateTokenCount,
    locale = "en",
    marker = writeDefaultMarker,
    keep = "start",
}: TruncateTextToTokensArgumentsType): TruncateTextToTokensResultType {
    assertMaxTokens("truncateTextToTokens", maxTokens);
    const totalTokens = countTokens(text);
    if (totalTokens <= maxTokens) {
        return { text, truncated: false, tokenCount: totalTokens };
    }

    const call = { text, maxTokens, countTokens, locale, marker, totalTokens };
    if (keep === "start") return truncateStart(call);

    const trimmed = text.trim();
    const trimmedTokens = countTokens(trimmed);
    if (trimmedTokens <= maxTokens) {
        return { text: trimmed, truncated: true, tokenCount: trimmedTokens };
    }

    const trimmedCall = { ...call, text: trimmed };

    return keep === "end"
        ? truncateEnd(trimmedCall)
        : truncateBoth(trimmedCall);
}

/** The shared values of one truncation call. */
type TruncateCallType = {
    text: string;
    maxTokens: number;
    countTokens: (text: string) => number;
    locale: string;
    marker: (omitted: TextTruncationOmittedType) => string;
    totalTokens: number;
};

/** Keeps the start of the text, with the marker after it. */
function truncateStart({
    text,
    maxTokens,
    countTokens,
    locale,
    marker,
    totalTokens,
}: TruncateCallType): TruncateTextToTokensResultType {
    const trimmed = text.trimEnd();
    const trimmedTokens = countTokens(trimmed);
    if (trimmedTokens <= maxTokens) {
        return { text: trimmed, truncated: true, tokenCount: trimmedTokens };
    }

    const build = (keptEnd: number): string => {
        const kept = text.slice(0, keptEnd).trimEnd();
        const note = marker({ tokens: totalTokens - countTokens(kept) });

        return kept !== "" && note !== "" ? `${kept}\n\n${note}` : kept + note;
    };

    assertMarkerFits(build(0), maxTokens, countTokens);

    const result = build(
        findFittingStart({
            text,
            locale,
            // A start that leaves only whitespace out is the whole text, which
            // was tried without a marker and did not fit.
            fits: (end) =>
                text.slice(end).trim() !== "" &&
                countTokens(build(end)) <= maxTokens,
        }),
    );

    return { text: result, truncated: true, tokenCount: countTokens(result) };
}

/** Keeps the end of a text without outer whitespace, with the marker first. */
function truncateEnd({
    text,
    maxTokens,
    countTokens,
    locale,
    marker,
    totalTokens,
}: TruncateCallType): TruncateTextToTokensResultType {
    const build = (keptStart: number): string => {
        const kept = text.slice(keptStart).trimStart();
        const note = marker({ tokens: totalTokens - countTokens(kept) });

        return kept !== "" && note !== "" ? `${note}\n\n${kept}` : note + kept;
    };

    assertMarkerFits(build(text.length), maxTokens, countTokens);

    const result = build(
        findFittingEnd({
            text,
            locale,
            fits: (start) =>
                text.slice(0, start).trim() !== "" &&
                countTokens(build(start)) <= maxTokens,
        }),
    );

    return { text: result, truncated: true, tokenCount: countTokens(result) };
}

/**
 * Keeps a start and an end of about equal token size of a text without outer
 * whitespace, with the marker between them. A side that fits no whole word
 * keeps part of its word.
 */
function truncateBoth({
    text,
    maxTokens,
    countTokens,
    locale,
    marker,
    totalTokens,
}: TruncateCallType): TruncateTextToTokensResultType {
    const build = (keptEnd: number, keptStart: number): string => {
        const start = text.slice(0, keptEnd).trimEnd();
        const end = text.slice(keptStart).trimStart();
        const keptTokens = countTokens(start) + countTokens(end);

        return joinBoth(
            start,
            marker({ tokens: totalTokens - keptTokens }),
            end,
        );
    };
    /** Whether the two parts leave text out between them and fit. */
    const fits = (keptEnd: number, keptStart: number): boolean =>
        keptEnd <= keptStart &&
        text.slice(keptEnd, keptStart).trim() !== "" &&
        countTokens(build(keptEnd, keptStart)) <= maxTokens;

    const markerAlone = build(0, text.length);
    assertMarkerFits(markerAlone, maxTokens, countTokens);

    const half = (maxTokens - countTokens(markerAlone)) / 2;
    // Gives the start half of the room, the end the rest, and the start what
    // is then left.
    const firstEnd = findFittingStart({
        text,
        locale,
        fits: (end) =>
            countTokens(text.slice(0, end).trimEnd()) <= half &&
            fits(end, text.length),
    });
    const keptStart = findFittingEnd({
        text,
        locale,
        fits: (start) => fits(firstEnd, start),
    });
    const widerEnd = findFittingStart({
        text,
        locale,
        fits: (end) => fits(end, keptStart),
    });
    const keptEnd = Math.max(firstEnd, widerEnd);
    const result = build(keptEnd, keptStart);

    return { text: result, truncated: true, tokenCount: countTokens(result) };
}

/** Joins a kept start, the marker and a kept end. */
function joinBoth(start: string, note: string, end: string): string {
    const parts = [start, note, end].filter((part) => part !== "");

    return parts.join("\n\n");
}

/** Throws when the marker alone is above the limit. */
function assertMarkerFits(
    markerAlone: string,
    maxTokens: number,
    countTokens: (text: string) => number,
): void {
    if (countTokens(markerAlone) > maxTokens) {
        throw new RangeError(
            `truncateTextToTokens: maxTokens must be at least the token count of the marker, received ${maxTokens}`,
        );
    }
}

/** Writes the default note: the omitted token count in square brackets. */
function writeDefaultMarker(omitted: TextTruncationOmittedType): string {
    return `[truncated: ~${omitted.tokens} tokens omitted]`;
}
