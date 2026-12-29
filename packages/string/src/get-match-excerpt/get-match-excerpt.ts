import { getExcerpt } from "../get-excerpt/get-excerpt.js";
import { toCount } from "../utils/count.util.js";
import { findLiteralMatches } from "../utils/literal-matches.util.js";
import type { LiteralMatchType } from "../utils/literal-matches.util.js";
import { readLocale } from "../utils/locale.util.js";
import { countUnits, splitIntoUnits } from "../utils/units.util.js";
import { isBreakingSpace } from "../utils/whitespace.util.js";
import type { GetMatchExcerptArgumentsType } from "./get-match-excerpt.type.js";

/** A half-open span of graphemes. */
type UnitSpanType = { start: number; end: number };

/**
 * Cuts out the part of a text that holds the most matches of a search, such
 * as the lines under a search result.
 *
 * The matches are those of `splitByMatches`. The excerpt is at most
 * `maximumLength` graphemes with its omissions, puts the matches near its
 * middle and is cut between words where it can be; a no-break space does not
 * part words. Of parts with as many matches, the first one wins. Text that fits
 * is returned whole. With no match, or a maximum too short for two omissions,
 * the result is the start of the text, as `getExcerpt` gives it.
 * `maximumLength` is a count: `NaN` and a negative one are `0`. Line breaks
 * stay. Nothing throws and no input is mutated.
 *
 * @example
 * getMatchExcerpt({ text: "The quick brown fox jumps over the lazy dog", query: "fox", maximumLength: 20 }) // "…brown fox jumps…"
 * getMatchExcerpt({ text: "A short note", query: "note" }) // "A short note"
 * @see {@link getExcerpt} Shortens a text from its start.
 * @see {@link splitByMatches} Splits the excerpt so the matches can be marked.
 */
export function getMatchExcerpt({
    text,
    query,
    maximumLength = 140,
    omission = "\u2026",
    ignoreCase = true,
    locale,
}: GetMatchExcerptArgumentsType): string {
    const limit = toCount(maximumLength);
    const units = splitIntoUnits(text);
    if (units.length <= limit) return text;

    const matches = findLiteralMatches({
        text,
        queries: typeof query === "string" ? [query] : query,
        ignoreCase,
        locale: readLocale(locale),
    });
    const omissionLength = countUnits(omission);
    const width = limit - 2 * omissionLength;
    if (matches.length === 0 || width <= 0) {
        return getExcerpt({ text, maximumLength: limit, omission });
    }

    const found = findDensestSpan(toUnitSpans(matches, units), width);
    const window = cutAtWords(
        units,
        placeWindow({
            found,
            width,
            edgeWidth: limit - omissionLength,
            length: units.length,
        }),
        found,
    );
    const body = units.slice(window.start, window.end).join("");

    return `${window.start > 0 ? omission : ""}${body}${window.end < units.length ? omission : ""}`;
}

/** The matches, which count code units, as spans of graphemes. */
function toUnitSpans(
    matches: readonly LiteralMatchType[],
    units: readonly string[],
): UnitSpanType[] {
    let unit = 0;
    let offset = 0;
    // The grapheme that holds the code unit at `index`, which never goes back.
    const unitAt = (index: number): number => {
        while (offset + units[unit]!.length <= index) {
            offset += units[unit]!.length;
            unit += 1;
        }

        return unit;
    };

    return matches.map((match) => ({
        start: unitAt(match.start),
        end: unitAt(match.end - 1) + 1,
    }));
}

/**
 * The span from the first to the last match of the fullest stretch of
 * `width` graphemes. A first match longer than that is the span when none
 * fits.
 */
function findDensestSpan(
    matches: readonly UnitSpanType[],
    width: number,
): UnitSpanType {
    let best = matches[0]!;
    let bestCount = 0;
    let after = 0;
    for (const [index, match] of matches.entries()) {
        after = Math.max(after, index);
        while ((matches[after]?.end ?? Infinity) - match.start <= width) {
            after += 1;
        }

        if (after - index > bestCount) {
            bestCount = after - index;
            best = { start: match.start, end: matches[after - 1]!.end };
        }
    }

    return best;
}

/**
 * The window around `found`. At either end of the text only one omission is
 * needed, so the window there is `edgeWidth` long.
 */
function placeWindow({
    found,
    width,
    edgeWidth,
    length,
}: {
    found: UnitSpanType;
    width: number;
    edgeWidth: number;
    length: number;
}): UnitSpanType {
    const spare = Math.max(0, width - (found.end - found.start));
    const start = found.start - Math.floor(spare / 2);
    if (start <= 0) return { start: 0, end: edgeWidth };
    if (start + width >= length) {
        return { start: length - edgeWidth, end: length };
    }

    return { start, end: start + width };
}

/**
 * Moves each cut end of the window toward the match, to a space, and drops
 * the spaces there. An end with no space before the match stays.
 */
function cutAtWords(
    units: readonly string[],
    window: UnitSpanType,
    found: UnitSpanType,
): UnitSpanType {
    const isSpace = (index: number): boolean => isBreakingSpace(units[index]!);
    let { start, end } = window;
    if (start > 0) {
        let word = start;
        while (word <= found.start && !isSpace(word - 1)) word += 1;
        if (word <= found.start) start = word;
        while (start < found.start && isSpace(start)) start += 1;
    }
    if (end < units.length) {
        let word = end;
        while (word >= found.end && !isSpace(word)) word -= 1;
        if (word >= found.end) end = word;
        while (end > found.end && isSpace(end - 1)) end -= 1;
    }

    return { start, end };
}
