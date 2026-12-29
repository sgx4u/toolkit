import { removeDiacritics, splitGraphemes } from "@sgx4u/string";
import { toCount } from "../utils/count.util.js";
import {
    isInvisibleAt,
    removeInvisibleCharacters,
} from "../utils/invisible-characters.util.js";
import {
    foldCase,
    foldLetterForms,
    isUnspacedWord,
} from "../utils/search-words.util.js";
import type {
    FindFuzzyMatchesArgumentsType,
    FuzzyMatchRangeType,
    FuzzyMatchType,
} from "./find-fuzzy-matches.type.js";

/** The most query-by-candidate cells the best alignment may fill. */
const maximumFuzzyCells = 1_000_000;

const nonLatinLetterExpression = /^(?!\p{Script=Latin})\p{L}/u;

const letterOrDigitExpression = /^[\p{L}\p{N}]/u;

/** Lower than any score, so that no alignment starts there. */
const unreachable = -1e9;

/** The bonus of a match inside a word. */
const insideBonus = 16;

/**
 * A text as the query is matched against it. A letter is one written
 * character without case and accents; `ß` and its like are two letters.
 */
type FuzzyTextType = {
    /** The letters that are compared. */
    letters: string[];
    /** For each letter, the index of the written character it comes from. */
    unitIndexes: number[];
    /** The written characters, without the invisible ones. */
    units: string[];
    /** The span of each written character in the text. */
    spans: FuzzyMatchRangeType[];
};

/**
 * Finds candidates whose characters contain the query in order, best first.
 *
 * The score prefers characters at a word start or at a capital in camelCase,
 * characters in a row, an early match and a short candidate. A word also
 * starts where a script written without spaces, such as Japanese, meets
 * another. Full-width letters and digits are ordinary ones, and a ligature
 * such as `ﬁ` is its letters. A curly apostrophe equals a straight one. Without
 * accents, a letter such as `ß` or `æ` is the two letters `ss` or `ae`. Outside Latin,
 * the start of a written character matches it, so a consonant typed before its
 * vowel sign, such as `क`, finds `कि`, and the whole character is highlighted.
 * A Korean syllable is one character that is compared whole, so a partly
 * typed one, such as `ㅎ` or `하`, does not find `한`.
 * Soft hyphens and other invisible characters are skipped. Compare scores of
 * one query only. The characters are matched where they give the highest
 * score; a candidate whose length times the length of the query passes
 * 1,000,000 takes the first place of each character instead. `ranges` are
 * half-open UTF-16 spans of the candidate, for highlighting. An empty query
 * matches every candidate with score `0`. Candidates with equal scores keep
 * their order. Nothing throws and no input is mutated.
 *
 * @decision A curly apostrophe, which phones type, equals a straight one.
 * @example
 * findFuzzyMatches({ query: "gco", candidates: ["git checkout", "grep"] }).map((match) => match.text)
 * // ["git checkout"]
 * findFuzzyMatches({ query: "zz", candidates: ["git checkout"] }) // []
 * findFuzzyMatches({ query: "gross", candidates: ["Groß"] })[0]?.ranges // [{ start: 0, end: 4 }]
 * findFuzzyMatches({ query: "क", candidates: ["किताब"] })[0]?.ranges // [{ start: 0, end: 2 }]
 * @see {@link findClosestMatches} Ranks candidates by edit similarity.
 * @see {@link searchItems} Searches the fields of objects, with typos.
 */
export function findFuzzyMatches({
    query,
    candidates,
    limit = Infinity,
    ignoreCase = true,
    ignoreDiacritics = true,
}: FindFuzzyMatchesArgumentsType): FuzzyMatchType[] {
    const read = (text: string): FuzzyTextType =>
        readFuzzyText(text, ignoreCase, ignoreDiacritics);
    const queryLetters = read(query).letters;
    const matches: FuzzyMatchType[] = [];
    for (const [index, text] of candidates.entries()) {
        const match = matchCandidate({ queryLetters, text, index, read });
        if (match !== undefined) matches.push(match);
    }

    // The sort is stable, so equal scores keep the order of the candidates.
    matches.sort((left, right) => right.score - left.score);

    return matches.slice(0, toCount(limit));
}

/** Splits `text` into its letters, with their places in it. */
function readFuzzyText(
    text: string,
    ignoreCase: boolean,
    ignoreDiacritics: boolean,
): FuzzyTextType {
    const read: FuzzyTextType = {
        letters: [],
        unitIndexes: [],
        units: [],
        spans: [],
    };
    let start = 0;
    for (const written of splitGraphemes(text)) {
        const unit = removeInvisibleCharacters(written);
        if (unit !== "") {
            // Invisible characters at the end are not highlighted.
            let end = start + written.length;
            while (isInvisibleAt(text, end - 1)) end -= 1;
            for (const letter of foldUnit(unit, ignoreCase, ignoreDiacritics)) {
                read.letters.push(letter);
                read.unitIndexes.push(read.units.length);
            }

            read.units.push(unit);
            read.spans.push({ start, end });
        }

        start += written.length;
    }

    return read;
}

/** Scores one candidate, or `undefined` when it does not hold the query. */
function matchCandidate({
    queryLetters,
    text,
    index,
    read,
}: {
    queryLetters: readonly string[];
    text: string;
    index: number;
    read: (text: string) => FuzzyTextType;
}): FuzzyMatchType | undefined {
    if (queryLetters.length === 0) return { text, index, score: 0, ranges: [] };

    const { letters, unitIndexes, units, spans } = read(text);
    const firstPositions = findFirstPositions(queryLetters, letters);
    if (firstPositions === undefined) return undefined;

    // Only the first letter of a written character can start a word.
    const bonuses = unitIndexes.map((unit, position) =>
        unit === unitIndexes[position - 1]
            ? insideBonus
            : readUnitBonus(units, unit),
    );
    const positions =
        queryLetters.length * letters.length > maximumFuzzyCells
            ? firstPositions
            : findBestPositions(queryLetters, letters, bonuses);

    return {
        text,
        index,
        score:
            scorePositions(positions, bonuses) +
            Math.max(0, 24 - letters.length) +
            (isWholeText(queryLetters, letters) ? 20 : 0),
        ranges: readRanges(positions, unitIndexes, spans),
    };
}

/** The letters of one written character, without case and accents. */
function foldUnit(
    unit: string,
    ignoreCase: boolean,
    ignoreDiacritics: boolean,
): string[] {
    if (!/\P{ASCII}/u.test(unit)) {
        return [ignoreCase ? unit.toLowerCase() : unit];
    }

    // Composed, so Korean written in parts equals its syllables.
    const composed = foldLetterForms(unit);
    const plain = ignoreDiacritics ? removeDiacritics(composed) : composed;
    const folded = ignoreCase ? foldCase(plain) : plain;

    return /^[A-Za-z]{2,}$/.test(folded) ? folded.split("") : [folded];
}

/** The first place of each query letter in order, or `undefined`. */
function findFirstPositions(
    queryLetters: readonly string[],
    letters: readonly string[],
): number[] | undefined {
    const positions: number[] = [];
    let from = 0;
    for (const queryLetter of queryLetters) {
        let position = from;
        while (
            position < letters.length &&
            !matchesLetter(letters[position] as string, queryLetter)
        ) {
            position += 1;
        }

        if (position === letters.length) return undefined;
        positions.push(position);
        from = position + 1;
    }

    return positions;
}

/** The score of a match at `position`, whatever is matched before it. */
function readUnitBonus(units: readonly string[], position: number): number {
    const current = units[position] as string;
    const previous = units[position - 1];
    if (previous === undefined) return 28;
    // A word starts after a separator, and where a script without spaces
    // meets another.
    if (
        !letterOrDigitExpression.test(previous) ||
        isUnspacedWord(previous) !== isUnspacedWord(current)
    ) {
        return 26;
    }

    const startsCapital =
        previous === previous.toLowerCase() &&
        current !== current.toLowerCase();

    return startsCapital ? 26 : insideBonus;
}

/**
 * The places of the query letters with the highest score.
 *
 * `scores[position]` is the best score of the letters so far when the last one
 * is matched at `position`, and `previousPositions` keeps where the letter
 * before it is then matched.
 */
function findBestPositions(
    queryLetters: readonly string[],
    letters: readonly string[],
    bonuses: readonly number[],
): number[] {
    const width = letters.length;
    const previousPositions = new Int32Array(queryLetters.length * width);
    let scores: number[] = [];
    for (const [queryIndex, queryLetter] of queryLetters.entries()) {
        const nextScores: number[] = [];
        // The best place before the one just left of `position`, whose score
        // falls by one for each letter that is passed over.
        let gapScore = unreachable;
        let gapPosition = -1;
        for (let position = 0; position < width; position += 1) {
            const rowIndex = queryIndex * width + position;
            const inRow = (scores[position - 1] ?? unreachable) + 8;
            let before = Math.max(inRow, gapScore);
            if (queryIndex === 0) before = -readLeadPenalty(position);
            previousPositions[rowIndex] =
                inRow >= gapScore ? position - 1 : gapPosition;
            nextScores.push(
                before > unreachable / 2 &&
                    matchesLetter(letters[position] as string, queryLetter)
                    ? before + (bonuses[position] as number)
                    : unreachable,
            );

            gapScore -= 1;
            const skipped = (scores[position - 1] ?? unreachable) - 1;
            if (skipped > gapScore) {
                gapScore = skipped;
                gapPosition = position - 1;
            }
        }

        scores = nextScores;
    }

    const positions: number[] = [];
    let position = scores.indexOf(
        scores.reduce((best, score) => Math.max(best, score), unreachable),
    );
    for (let row = queryLetters.length - 1; row >= 0; row -= 1) {
        positions.push(position);
        position = previousPositions[row * width + position] as number;
    }

    return positions.reverse();
}

/** The score of the chosen places: a gap costs one for each letter in it. */
function scorePositions(
    positions: readonly number[],
    bonuses: readonly number[],
): number {
    let score = -readLeadPenalty(positions[0] as number);
    for (const [index, position] of positions.entries()) {
        score += bonuses[position] as number;
        if (index === 0) continue;

        const gap = position - (positions[index - 1] as number) - 1;
        score += gap === 0 ? 8 : -gap;
    }

    return score;
}

/** Whether the query is the whole text, as it is written. */
function isWholeText(
    queryLetters: readonly string[],
    letters: readonly string[],
): boolean {
    return (
        queryLetters.length === letters.length &&
        queryLetters.every((letter, index) => letter === letters[index])
    );
}

/** The code-unit spans of the places, with neighbours joined. */
function readRanges(
    positions: readonly number[],
    unitIndexes: readonly number[],
    spans: readonly FuzzyMatchRangeType[],
): FuzzyMatchRangeType[] {
    const ranges: FuzzyMatchRangeType[] = [];
    let previous = -Infinity;
    for (const position of positions) {
        const unit = unitIndexes[position] as number;
        const { start, end } = spans[unit]!;
        // Neighbours, also with invisible characters between them.
        if (unit - previous <= 1) ranges[ranges.length - 1]!.end = end;
        else ranges.push({ start, end });

        previous = unit;
    }

    return ranges;
}

/**
 * Whether the query letter matches the letter. A person who is still typing
 * has a consonant before its vowel sign, so outside Latin the start of a
 * written character matches it. Emoji are no letters and stay whole.
 */
function matchesLetter(letter: string, queryLetter: string): boolean {
    return (
        letter === queryLetter ||
        (letter.startsWith(queryLetter) &&
            nonLatinLetterExpression.test(queryLetter))
    );
}

/**
 * What the letters before the first match cost. The cost stops growing, so a
 * compact match late in a candidate still wins over a loose early one.
 */
function readLeadPenalty(position: number): number {
    return Math.min(position, 8);
}
