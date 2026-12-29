import type { StringUnitType } from "../types/string-unit.type.js";
import { toCount } from "./count.util.js";
import { toLowerCaseIn } from "./locale.util.js";
import { splitIntoUnits } from "./units.util.js";

/**
 * Folds the case of `text` when `ignoreCase` is set.
 *
 * The result has the same length as `text`, so an index in the result is an
 * index in `text`. Only case is removed: accents and normalization forms
 * still differ. A Greek final sigma becomes `σ`. A character whose lowercase
 * has another length, such as `İ` outside Turkish, is kept.
 */
export function foldSearchText(
    text: string,
    ignoreCase: boolean,
    locale: string[] | undefined,
): string {
    if (!ignoreCase) return text;

    const lowered = toLowerCaseIn(text, locale);
    const folded =
        lowered.length === text.length
            ? lowered
            : Array.from(text, (character) =>
                  lowerCharacter(character, locale),
              ).join("");

    return folded.replaceAll("ς", "σ");
}

/** Whether the units at `index` are the units of `searchUnits`. */
export function windowMatches(
    units: readonly string[],
    index: number,
    searchUnits: readonly string[],
): boolean {
    return searchUnits.every(
        (searchUnit, offset) => units[index + offset] === searchUnit,
    );
}

/**
 * Returns the first index at or after `fromIndex` where `searchUnits` starts,
 * or `-1`.
 *
 * This is the Knuth-Morris-Pratt search: the time grows with the sum of the
 * two lengths and not with their product.
 *
 * `searchUnits` has at least one unit.
 */
export function findUnits(
    units: readonly string[],
    searchUnits: readonly string[],
    fromIndex: number,
): number {
    const fallbacks = [0];
    let matched = 0;
    const advance = (unit: string | undefined): void => {
        while (matched > 0 && unit !== searchUnits[matched]) {
            matched = fallbacks[matched - 1] as number;
        }

        if (unit === searchUnits[matched]) matched += 1;
    };

    for (let index = 1; index < searchUnits.length; index += 1) {
        advance(searchUnits[index]);
        fallbacks.push(matched);
    }

    matched = 0;
    for (let index = fromIndex; index < units.length; index += 1) {
        advance(units[index]);
        if (matched === searchUnits.length) return index - matched + 1;
    }

    return -1;
}

/**
 * Returns the first or last unit index of `search` in `text`, or `-1`.
 *
 * An empty `search` matches at the clamped `fromIndex`. A match that starts
 * at the line feed of a `\r\n` grapheme has the index of that grapheme.
 */
export function findMatchIndex({
    text,
    search,
    fromIndex,
    unit,
    ignoreCase,
    locale,
    last,
}: {
    text: string;
    search: string;
    fromIndex: number | undefined;
    unit: StringUnitType;
    ignoreCase: boolean;
    locale: string[] | undefined;
    last: boolean;
}): number {
    const { parts, owners, firsts } = splitSearchParts(
        text,
        unit,
        ignoreCase,
        locale,
    );
    const searchParts = splitSearchParts(
        search,
        unit,
        ignoreCase,
        locale,
    ).parts;
    const unitCount = firsts.length - 1;
    const start =
        fromIndex === undefined
            ? last
                ? unitCount
                : 0
            : toCount(fromIndex, unitCount);
    if (searchParts.length === 0) return start;

    const lastStart = parts.length - searchParts.length;
    if (lastStart < 0) return -1;
    if (!last) {
        const index = findUnits(parts, searchParts, firsts[start] as number);

        return index === -1 ? -1 : (owners[index] as number);
    }

    const latest =
        start < unitCount ? (firsts[start + 1] as number) - 1 : parts.length;
    const reversedIndex = findUnits(
        parts.slice().reverse(),
        searchParts.slice().reverse(),
        Math.max(lastStart - latest, 0),
    );

    return reversedIndex === -1
        ? -1
        : (owners[lastStart - reversedIndex] as number);
}

/** The parts a search compares, with the unit each part belongs to. */
export type SearchPartsType = {
    /** The units, with each `\r\n` grapheme as its two characters. */
    parts: string[];
    /** For each part, the index of the unit it belongs to. */
    owners: number[];
    /** For each unit, the index of its first part, then the part count. */
    firsts: number[];
};

/**
 * Splits folded text into the parts a search compares.
 *
 * The parts are the units, except that a `\r\n` grapheme is its carriage
 * return and its line feed, so a search for either one finds it in text
 * with Windows line ends. `owners` and `firsts` map between parts and
 * units, so positions and results stay in units. At most `maximumCount` units
 * of the text are read.
 */
export function splitSearchParts(
    text: string,
    unit: StringUnitType,
    ignoreCase: boolean,
    locale: string[] | undefined,
    maximumCount?: number,
): SearchPartsType {
    const parts: string[] = [];
    const owners: number[] = [];
    const firsts: number[] = [];
    const units = splitIntoUnits(
        foldSearchText(text, ignoreCase, locale),
        unit,
        maximumCount,
    );
    for (const [index, part] of units.entries()) {
        firsts.push(parts.length);
        if (part === "\r\n") {
            parts.push("\r", "\n");
            owners.push(index, index);
        } else {
            parts.push(part);
            owners.push(index);
        }
    }

    firsts.push(parts.length);

    return { parts, owners, firsts };
}

/**
 * Lower-cases one character, or keeps it when its lowercase has another
 * length.
 */
function lowerCharacter(
    character: string,
    locale: string[] | undefined,
): string {
    const lowered = toLowerCaseIn(character, locale);
    if (lowered.length === character.length) return lowered;

    const fallback = character.toLowerCase();

    return fallback.length === character.length ? fallback : character;
}
