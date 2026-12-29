import { getSegmenter } from "./segmenter.util.js";

/**
 * Returns a test for whether a UTF-16 index of `text` is a grapheme boundary.
 *
 * The start and the end of `text` are boundaries. The point between a
 * carriage return and a line feed also counts, so a search for `\n` still
 * finds every line end.
 */
export function createBoundaryTest(text: string): (index: number) => boolean {
    let segments: Intl.Segments | undefined;
    // The last grapheme looked up. Every other index inside it is answered
    // from here, so one very long grapheme is read only once.
    let start = 0;
    let end = 0;

    return (index) => {
        if (index <= 0 || index >= text.length) return true;
        const before = text.charCodeAt(index - 1);
        const after = text.charCodeAt(index);
        if (before === 13 && after === 10) return true;
        if (before < 0x80 && after < 0x80) return true;

        if (index < start || index >= end) {
            segments ??= getSegmenter("grapheme").segment(text);
            const found = segments.containing(index) as Intl.SegmentData;
            start = found.index;
            end = start + found.segment.length;
        }

        return index === start;
    };
}

/**
 * Returns the index of the first or last match of `search` in `haystack` that
 * starts and ends on a boundary, or `-1`. The first is looked for from
 * `fromIndex` on, and the last, with `fromEnd`, at or before it.
 *
 * `haystack` has the same indexes as the text `isBoundary` was made for.
 */
export function findWholeGraphemeMatch({
    haystack,
    search,
    fromIndex = 0,
    fromEnd = false,
    isBoundary,
}: {
    haystack: string;
    search: string;
    fromIndex?: number;
    fromEnd?: boolean;
    isBoundary: (index: number) => boolean;
}): number {
    const accepts = (index: number): boolean =>
        isBoundary(index) && isBoundary(index + search.length);

    if (fromEnd) {
        let index = haystack.lastIndexOf(search, fromIndex);
        while (index > 0 && !accepts(index)) {
            index = haystack.lastIndexOf(search, index - 1);
        }

        return index === -1 || accepts(index) ? index : -1;
    }

    let index = haystack.indexOf(search, fromIndex);
    while (index !== -1 && !accepts(index)) {
        index = haystack.indexOf(search, index + 1);
    }

    return index;
}

/** Whether `text` starts with `affix` and the affix ends on a boundary. */
export function startsWithWhole(text: string, affix: string): boolean {
    return text.startsWith(affix) && createBoundaryTest(text)(affix.length);
}

/** Whether `text` ends with `affix` and the affix starts on a boundary. */
export function endsWithWhole(text: string, affix: string): boolean {
    return (
        text.endsWith(affix) &&
        createBoundaryTest(text)(text.length - affix.length)
    );
}

/**
 * Replaces every match of `search` in `text` that starts and ends on a
 * boundary, from left to right without overlap.
 *
 * `search` has at least one character.
 */
export function replaceWholeGraphemeMatches(
    text: string,
    search: string,
    replacement: string,
): string {
    const isBoundary = createBoundaryTest(text);
    let result = "";
    let cursor = 0;
    let index = findWholeGraphemeMatch({
        haystack: text,
        search,
        isBoundary,
    });
    while (index !== -1) {
        result += text.slice(cursor, index) + replacement;
        cursor = index + search.length;
        index = findWholeGraphemeMatch({
            haystack: text,
            search,
            fromIndex: cursor,
            isBoundary,
        });
    }

    return result + text.slice(cursor);
}
