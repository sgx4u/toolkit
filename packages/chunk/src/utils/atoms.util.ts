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
    (text, range) => splitAtPattern(text, range, /\r?\n(?:[ \t]*\r?\n)+/g),
    (text, range) => splitAtPattern(text, range, /\r?\n/g),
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
 * @throws {@link RangeError} When one character alone does not fit.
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
    const atoms = findAtoms({ text, range, rank, fits, locale });
    if (atoms === undefined) {
        throw new RangeError(
            `${functionName}: maxTokens must be at least the token count of one character, received ${maxTokens}`,
        );
    }

    return atoms;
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
}: {
    text: string;
    range: RangeType;
    /** The rank of the first atom. */
    rank: number;
    fits: FitsType;
    locale: string;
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
        if (splitter === undefined) return undefined;

        const atoms: AtomType[] = [];
        for (const [index, part] of splitter(text, piece, locale).entries()) {
            const partAtoms = splitToFit(
                part,
                level + 1,
                index === 0 ? pieceRank : paragraphRank - level,
            );
            if (partAtoms === undefined) return undefined;
            atoms.push(...partAtoms);
        }

        return atoms;
    }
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
 * @decision A chunk grows one atom at a time and the growing text is checked each time; no search saves calls to `fits`, because a chunk of sentences needs a few dozen.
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
        const fitsUpTo = (end: number): boolean =>
            fits({ start: atoms[chunkStart]!.start, end: atoms[end]!.end });
        /** Finds the atom the chunk ends with, for the current `chunkStart`. */
        const findEnd = (): number => {
            let end = first;
            while (end + 1 < atoms.length && fitsUpTo(end + 1)) end += 1;

            return end + 1 < atoms.length
                ? findCut(atoms, chunkStart, first, end)
                : end;
        };

        while (chunkStart < first && !fitsUpTo(first)) chunkStart += 1;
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
        chunkStart = findOverlapStart(atoms, last, overlapFits);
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

/** Splits a span into sentences, words or characters. A piece of only whitespace joins a neighbour. */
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

    return joinBlankPieces(text, pieces);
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
        if (text.slice(piece.start, piece.end).trim() !== "") {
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
    let overlapStart = last + 1;
    if (overlapFits === undefined) return overlapStart;
    for (let index = last; index >= 0; index -= 1) {
        const range = { start: atoms[index]!.start, end: atoms[last]!.end };
        if (!overlapFits(range)) break;
        if (atoms[index]!.rank >= sentenceRank) overlapStart = index;
    }

    return overlapStart;
}
