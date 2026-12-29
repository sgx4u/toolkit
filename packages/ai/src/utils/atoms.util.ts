import { findLastFit } from "./last-fit.util.js";
import type { CountTokensType } from "../types/chunk.type.js";
import { createFits, trimRange } from "./range.util.js";
import type { RangeType } from "./range.util.js";

/**
 * A piece of text that is never cut. `rank` says how good a place its start
 * is to cut a chunk: a higher rank is a better place.
 */
export type AtomType = RangeType & {
    rank: number;
};

/** Tells whether the text of a span fits in one chunk. */
export type FitsType = (range: RangeType) => boolean;

/** The rank of an atom that must stay with the atom before it, such as the text under a heading. */
export const keepTogetherRank = -1;

/** The rank of an atom that starts a sentence. Overlap starts at this rank or higher. */
export const sentenceRank = 2;

/** The rank of an atom that starts after a blank line. */
export const paragraphRank = 4;

type SplitterType = (
    text: string,
    range: RangeType,
    locale: string,
) => RangeType[];

/**
 * The ways to split a span, from the largest pieces to the smallest: at blank
 * lines, at line breaks, into sentences, into words and into characters. The
 * rank of a piece is `paragraphRank` minus its position here.
 */
const splitters: SplitterType[] = [
    (text, range) =>
        splitAtPattern(
            text,
            range,
            /(?:\r\n|\r(?!\n)|\n)(?:[ \t]*(?:\r\n|\r(?!\n)|\n))+/g,
        ),
    (text, range) => splitAtPattern(text, range, /\r\n|\r|\n/g),
    (text, range, locale) =>
        splitWithSegmenter(text, range, locale, "sentence"),
    (text, range, locale) => splitWithSegmenter(text, range, locale, "word"),
    (text, range, locale) =>
        splitWithSegmenter(text, range, locale, "grapheme"),
];

const segmenters = new Map<string, Intl.Segmenter>();

/**
 * Splits a span into atoms that each fit in one chunk, cutting at the
 * largest natural boundary that makes a piece fit: a blank line, a line
 * break, a sentence, a word, then a character.
 *
 * The atoms are in order and cover the whole span without gaps. Whitespace
 * between two pieces belongs to the piece before it, and whitespace at the
 * start of the span to the first piece. The span must hold some text.
 *
 * @throws {@link RangeError} When one character, with the indent of its line, does not fit.
 */
export function listAtoms({
    text,
    range,
    rank,
    fits,
    locale,
    functionName,
    maxTokens,
}: {
    text: string;
    range: RangeType;
    /** The rank of the first atom. */
    rank: number;
    fits: FitsType;
    locale: string;
    /** The public function, named in the error. */
    functionName: string;
    /** The limit `fits` checks, shown in the error. */
    maxTokens: number;
}): AtomType[] {
    let unfit = range;
    const atoms = findAtoms({
        text,
        range,
        rank,
        fits,
        locale,
        onUnfit: (piece) => {
            unfit = piece;
        },
    });
    if (atoms === undefined) {
        throw new RangeError(
            `${functionName}: maxTokens must be at least the token count of one character${describeIndent(text, unfit)}, received ${maxTokens}`,
        );
    }

    return atoms;
}

/** Names the indent that counts with a piece that cannot be split, for an error. Empty when it has none. */
export function describeIndent(text: string, piece: RangeType): string {
    const { start, end } = trimRange(text, piece);

    return /^\s/.test(text.slice(start, end))
        ? " and the indent of its line"
        : "";
}

/**
 * Splits a span into atoms as `listAtoms` does, and gives `undefined` in
 * place of the error when one character alone does not fit.
 */
export function findAtoms({
    text,
    range,
    rank,
    fits,
    locale,
    onUnfit,
}: {
    text: string;
    range: RangeType;
    /** The rank of the first atom. */
    rank: number;
    fits: FitsType;
    locale: string;
    /** Gets the piece that cannot be split and does not fit. */
    onUnfit?: (piece: RangeType) => void;
}): AtomType[] | undefined {
    return splitToFit(range, 0, rank);

    /** Returns the span as one atom when it fits, or the atoms of its pieces, or `undefined` when a piece that cannot be split does not fit. */
    function splitToFit(
        piece: RangeType,
        level: number,
        pieceRank: number,
    ): AtomType[] | undefined {
        if (fits(piece)) return [{ ...piece, rank: pieceRank }];
        const splitter = splitters[level];
        if (splitter === undefined) {
            onUnfit?.(piece);
            return undefined;
        }

        const atoms: AtomType[] = [];
        for (const [index, part] of splitter(text, piece, locale).entries()) {
            const partAtoms = splitToFit(
                part,
                level + 1,
                index === 0 ? pieceRank : paragraphRank - level,
            );
            if (partAtoms === undefined) return undefined;
            // A push of a whole list overflows the stack when the list is long.
            for (const atom of partAtoms) atoms.push(atom);
        }

        return atoms;
    }
}

/**
 * Finds where the longest start of a text that passes `fits` ends, cutting at
 * the largest natural boundary: after whole paragraphs first, then after whole
 * lines of the first paragraph that does not pass, then after its whole
 * sentences and words. A word is cut between characters only when it is the
 * first word and does not pass whole, so a kept start never ends inside a
 * word that could have been left out.
 *
 * @returns The index the kept start ends at, as `String#slice` counts it. `0` when not even the first character passes.
 */
export function findFittingStart({
    text,
    locale,
    fits,
    wholeWords = false,
}: {
    text: string;
    locale: string;
    /** Tells whether the start of the text up to `end` may be kept. */
    fits: (end: number) => boolean;
    /** Never cuts between characters, even when nothing is kept then. */
    wholeWords?: boolean;
}): number {
    let range: RangeType = { start: 0, end: text.length };
    let keptEnd = 0;
    for (const [level, splitter] of splitters.entries()) {
        const isCharacterLevel = level === splitters.length - 1;
        if (isCharacterLevel && (wholeWords || keptEnd > 0)) break;
        const pieces = splitter(text, range, locale);
        const count = findLastFit(0, pieces.length, (candidate) =>
            fits(pieces[candidate - 1]!.end),
        );
        keptEnd = pieces[count - 1]?.end ?? keptEnd;
        const firstTooLong = pieces[count];
        if (firstTooLong === undefined) break;
        range = firstTooLong;
    }

    return keptEnd;
}

/**
 * Finds where the longest end of a text that passes `fits` starts, cutting at
 * the largest natural boundary: whole paragraphs from the end first, then
 * whole lines of the last paragraph that does not pass, then its whole
 * sentences and words. A word is cut between characters only when it is the
 * last word and does not pass whole, so a kept end never starts inside a
 * word that could have been left out.
 *
 * @returns The index the kept end starts at, as `String#slice` counts it. `text.length` when not even the last character passes.
 */
export function findFittingEnd({
    text,
    locale,
    fits,
    wholeWords = false,
}: {
    text: string;
    locale: string;
    /** Tells whether the end of the text from `start` on may be kept. */
    fits: (start: number) => boolean;
    /** Never cuts between characters, even when nothing is kept then. */
    wholeWords?: boolean;
}): number {
    let range: RangeType = { start: 0, end: text.length };
    let keptStart = text.length;
    for (const [level, splitter] of splitters.entries()) {
        const isCharacterLevel = level === splitters.length - 1;
        if (isCharacterLevel && (wholeWords || keptStart < text.length)) break;
        const pieces = splitter(text, range, locale);
        const count = findLastFit(0, pieces.length, (candidate) =>
            fits(pieces[pieces.length - candidate]!.start),
        );
        keptStart = pieces[pieces.length - count]?.start ?? keptStart;
        const firstTooLong = pieces[pieces.length - count - 1];
        if (firstTooLong === undefined) break;
        range = firstTooLong;
    }

    return keptStart;
}

/**
 * Groups the atoms of a text into chunks as `packAtoms` does, where an overlap
 * is at most `overlapTokens` tokens of that text and `0` repeats nothing.
 */
export function packTextAtoms({
    text,
    atoms,
    fits,
    countTokens,
    overlapTokens,
}: {
    text: string;
    atoms: readonly AtomType[];
    fits: FitsType;
    countTokens: CountTokensType;
    overlapTokens: number;
}): RangeType[] {
    return packAtoms({
        atoms,
        fits,
        ...(overlapTokens > 0 && {
            overlapFits: createFits(text, countTokens, overlapTokens),
        }),
    });
}

/**
 * Groups atoms into chunks, each as long as fits.
 *
 * A chunk that cannot take the next atom ends at the best boundary in its
 * second half: the highest rank, and the last one among equals. A boundary of
 * `keepTogetherRank` is used only when the chunk has no other. With
 * `overlapFits`, a chunk starts with the last atoms of the chunk before it:
 * as many as `overlapFits` allows, from the start of a sentence or a larger
 * piece, and fewer when the chunk would not fit or would end at a boundary of
 * `keepTogetherRank`.
 *
 * @returns The span of each chunk, in order. Every atom is in at least one.
 * @decision The end of a chunk is found with `findLastFit`, not by checking the text after every atom: with an exact token counter, a chunk of thousands of atoms would count its growing text thousands of times.
 */
export function packAtoms({
    atoms,
    fits,
    overlapFits,
}: {
    atoms: readonly AtomType[];
    fits: FitsType;
    /** Tells whether a span is short enough to repeat. Without it nothing is repeated. */
    overlapFits?: FitsType;
}): RangeType[] {
    const ranges: RangeType[] = [];
    // The chunk's text starts at `chunkStart`; `first` is its first atom that
    // no earlier chunk holds.
    let chunkStart = 0;
    let first = 0;

    while (first < atoms.length) {
        const fitsFrom = (start: number, end: number): boolean =>
            fits({ start: atoms[start]!.start, end: atoms[end]!.end });
        /** Finds the atom the chunk ends with, for the current `chunkStart`. */
        const findEnd = (): number => {
            const end = findLastFit(first, atoms.length - 1, (candidate) =>
                fitsFrom(chunkStart, candidate),
            );
            if (end + 1 === atoms.length) return end;
            const cut = findCut(atoms, chunkStart, first, end);

            // A tokenizer can count a shorter text one token higher, and the
            // search has not checked every shorter end.
            return cut === end || fitsFrom(chunkStart, cut) ? cut : end;
        };

        // The last start that is still too early, plus one.
        chunkStart =
            findLastFit(
                chunkStart - 1,
                first - 1,
                (candidate) => !fitsFrom(candidate, first),
            ) + 1;
        let last = findEnd();
        // A chunk that would end before an atom that stays with the one
        // before it repeats less, one atom at a time, to make room for both.
        while (
            chunkStart < first &&
            atoms[last + 1]?.rank === keepTogetherRank
        ) {
            chunkStart += 1;
            last = findEnd();
        }

        ranges.push({ start: atoms[chunkStart]!.start, end: atoms[last]!.end });
        first = last + 1;
        // An overlap can be allowed more than the whole chunk held, when
        // `fits` also counts what is written around a chunk.
        chunkStart = Math.max(
            chunkStart,
            findOverlapStart(atoms, last, overlapFits),
        );
    }

    return ranges;
}

/** Splits a span after every match of a pattern, so each piece ends with its separator. A piece of only whitespace joins a neighbour. */
function splitAtPattern(
    text: string,
    { start, end }: RangeType,
    pattern: RegExp,
): RangeType[] {
    const pieces: RangeType[] = [];
    let pieceStart = start;
    for (const match of text.slice(start, end).matchAll(pattern)) {
        const pieceEnd = start + match.index + match[0].length;
        pieces.push({ start: pieceStart, end: pieceEnd });
        pieceStart = pieceEnd;
    }

    if (pieceStart < end) pieces.push({ start: pieceStart, end });

    return joinBlankPieces(text, pieces);
}

/** Splits a span into sentences, words or characters. A punctuation mark stays with its word, and a piece of only whitespace joins a neighbour. */
function splitWithSegmenter(
    text: string,
    { start, end }: RangeType,
    locale: string,
    granularity: "sentence" | "word" | "grapheme",
): RangeType[] {
    const key = `${locale} ${granularity}`;
    const segmenter =
        segmenters.get(key) ?? new Intl.Segmenter(locale, { granularity });
    segmenters.set(key, segmenter);

    const pieces = [...segmenter.segment(text.slice(start, end))].map(
        ({ segment, index }) => ({
            start: start + index,
            end: start + index + segment.length,
        }),
    );

    return joinBlankPieces(
        text,
        granularity === "word" ? joinMarks(text, pieces) : pieces,
    );
}

/**
 * Joins the punctuation marks among the word pieces to a word, so no cut falls
 * between the two. An opening bracket or quote, and a mark written right
 * before a word such as the dot of `.env`, go with the piece after them.
 * Every other mark goes with the piece before it, over a space too, as in the
 * French `Bonjour !`.
 */
function joinMarks(text: string, pieces: RangeType[]): RangeType[] {
    const joined: RangeType[] = [];
    // Where the marks that wait for the piece after them start.
    let openStart: number | undefined;
    for (const { start, end } of pieces) {
        const segment = text.slice(start, end);
        if (isBlank(text, { start, end })) {
            if (openStart === undefined) joined.push({ start, end });
            continue;
        }
        if (!/^\p{P}+$/u.test(segment)) {
            joined.push({ start: openStart ?? start, end });
            openStart = undefined;
            continue;
        }

        const touchesBefore = /\S/.test(text.charAt(start - 1));
        const touchesAfter = /\S/.test(text.charAt(end));
        const opens =
            touchesBefore === touchesAfter
                ? /^[\p{Ps}\p{Pi}]/u.test(segment)
                : touchesAfter;
        if (opens || (openStart !== undefined && touchesAfter)) {
            openStart ??= start;
            continue;
        }

        let index = joined.length - 1;
        while (index >= 0 && isBlank(text, joined[index]!)) index -= 1;
        const previous = joined[index];
        if (previous === undefined) {
            openStart ??= start;
        } else {
            previous.end = end;
            joined.length = index + 1;
            openStart = undefined;
        }
    }

    if (openStart !== undefined) {
        joined.push({ start: openStart, end: pieces.at(-1)!.end });
    }

    return joined;
}

/**
 * Joins every piece of only whitespace to the piece before it, or to the
 * piece after it when it comes first.
 */
function joinBlankPieces(text: string, pieces: RangeType[]): RangeType[] {
    const joined: RangeType[] = [];
    let nextStart: number | undefined;
    for (const piece of pieces) {
        const previous = joined.at(-1);
        if (!isBlank(text, piece)) {
            joined.push({ start: nextStart ?? piece.start, end: piece.end });
            nextStart = undefined;
        } else if (previous === undefined) {
            nextStart ??= piece.start;
        } else {
            previous.end = piece.end;
        }
    }

    return joined;
}

/** Tells whether a span holds only whitespace. */
function isBlank(text: string, { start, end }: RangeType): boolean {
    return text.slice(start, end).trim() === "";
}

/**
 * Picks the atom a full chunk ends with: the one before the best boundary in
 * the chunk's second half, or before the middle when every later boundary
 * keeps two atoms together.
 */
function findCut(
    atoms: readonly AtomType[],
    chunkStart: number,
    first: number,
    last: number,
): number {
    const middle = (atoms[chunkStart]!.start + atoms[last]!.end) / 2;
    let best = last;
    for (let index = last - 1; index >= first; index -= 1) {
        const bestRank = atoms[best + 1]!.rank;
        if (atoms[index]!.end < middle && bestRank !== keepTogetherRank) break;
        if (atoms[index + 1]!.rank > bestRank) best = index;
    }

    return best;
}

/** Finds the atom the next chunk's text starts at: the first one after `last` when nothing is repeated. */
function findOverlapStart(
    atoms: readonly AtomType[],
    last: number,
    overlapFits: FitsType | undefined,
): number {
    if (overlapFits === undefined) return last + 1;
    const count = findLastFit(0, last + 1, (candidate) =>
        overlapFits({
            start: atoms[last + 1 - candidate]!.start,
            end: atoms[last]!.end,
        }),
    );
    let start = last + 1 - count;
    while (start <= last && atoms[start]!.rank < sentenceRank) start += 1;

    return start;
}

/** Lists every character of a text as an atom, whitespace too. */
export function listCharacters(text: string, locale: string): AtomType[] {
    const segmenter = new Intl.Segmenter(locale, { granularity: "grapheme" });

    return Array.from(segmenter.segment(text), ({ segment, index }) => ({
        start: index,
        end: index + segment.length,
        rank: 0,
    }));
}
