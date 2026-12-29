import type { ResolvedChunkOptionsType } from "./chunk-options.util.js";
import { listAtoms, packTextAtoms, paragraphRank } from "./atoms.util.js";
import type { AtomType } from "./atoms.util.js";
import { createFits, trimRange } from "./range.util.js";

/** A chunk of texts that were joined, and which of them it holds. */
export type SegmentRangeType = {
    text: string;
    tokenCount: number;
    /** The index of the first text the chunk holds a part of. */
    first: number;
    /** The index of the last text the chunk holds a part of. */
    last: number;
};

/**
 * Groups texts into chunks, joined with a line break. A text is cut only when
 * it does not fit alone, and overlap repeats whole texts or whole sentences.
 * No text may be blank.
 *
 * @throws {@link RangeError} When one character alone does not fit.
 */
export function chunkTexts({
    texts,
    options: { maxTokens, overlapTokens, countTokens, locale },
    functionName,
}: {
    texts: readonly string[];
    options: ResolvedChunkOptionsType;
    /** The public function, named in the error. */
    functionName: string;
}): SegmentRangeType[] {
    const text = texts.join("\n");
    const fits = createFits(text, countTokens, maxTokens);
    const atoms: AtomType[] = [];
    // The text each atom comes from, by the offset the atom starts and ends at.
    const indexByStart = new Map<number, number>();
    const indexByEnd = new Map<number, number>();
    let start = 0;
    for (const [index, segment] of texts.entries()) {
        const end = Math.min(start + segment.length + 1, text.length);
        const segmentAtoms = listAtoms({
            text,
            range: { start, end },
            rank: paragraphRank,
            fits,
            locale,
            functionName,
            maxTokens,
        });
        for (const atom of segmentAtoms) {
            atoms.push(atom);
            indexByStart.set(atom.start, index);
            indexByEnd.set(atom.end, index);
        }

        start = end;
    }

    return packTextAtoms({
        text,
        atoms,
        fits,
        countTokens,
        overlapTokens,
    }).map((range) => {
        const trimmed = trimRange(text, range);
        const chunk = text.slice(trimmed.start, trimmed.end);

        return {
            text: chunk,
            tokenCount: countTokens(chunk),
            first: indexByStart.get(range.start)!,
            last: indexByEnd.get(range.end)!,
        };
    });
}
