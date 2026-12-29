import { createBoundaryTest } from "./grapheme-match.util.js";
import { foldSearchText } from "./search.util.js";

/** A half-open span of the original text, in UTF-16 code units. */
export type LiteralMatchType = {
    /** Index of the first code unit of the match. */
    start: number;
    /** Index after the last code unit of the match. */
    end: number;
};

/** One state of the automaton that reads the text from its end. */
type SearchNodeType = {
    next: Map<string, SearchNodeType>;
    fail: SearchNodeType | undefined;
    match: number | undefined;
    shorter: SearchNodeType | undefined;
};

/**
 * Finds non-overlapping literal matches of `queries` in `text`.
 *
 * At one place the longest query wins. A match that starts or ends inside a
 * grapheme is skipped, except that the point between `\r` and `\n` still
 * counts as a boundary. An empty query is ignored. The matches are in order.
 *
 * @example
 * findLiteralMatches({ text: "Hello", queries: ["ell"], ignoreCase: true, locale: undefined })
 * // [{ start: 1, end: 4 }]
 */
export function findLiteralMatches({
    text,
    queries,
    ignoreCase,
    locale,
}: {
    text: string;
    queries: readonly string[];
    ignoreCase: boolean;
    locale: string[] | undefined;
}): LiteralMatchType[] {
    const searches = queries
        .filter((query) => query.length > 0)
        .map((query) => foldSearchText(query, ignoreCase, locale));
    if (text.length === 0 || searches.length === 0) return [];

    const folded = foldSearchText(text, ignoreCase, locale);
    const longestAt = findLongestMatches(
        folded,
        buildSearchAutomaton(searches),
    );
    const isBoundary = createBoundaryTest(text);
    const matches: LiteralMatchType[] = [];
    let cursor = 0;
    while (cursor < text.length) {
        const length = acceptedLength({
            longestAt,
            cursor,
            isBoundary,
        });
        if (length === 0) {
            cursor += 1;
            continue;
        }

        matches.push({ start: cursor, end: cursor + length });
        cursor += length;
    }

    return matches;
}

/**
 * Builds an Aho-Corasick automaton of the searches, each written backwards.
 * Reading the text from its end then gives, at every index, the longest
 * search that starts there.
 */
function buildSearchAutomaton(searches: readonly string[]): SearchNodeType {
    const root = createSearchNode();
    for (const search of searches) {
        let node = root;
        for (let index = search.length - 1; index >= 0; index -= 1) {
            const character = search.charAt(index);
            let next = node.next.get(character);
            if (next === undefined) {
                next = createSearchNode();
                node.next.set(character, next);
            }

            node = next;
        }

        node.match = search.length;
    }

    const queue: SearchNodeType[] = [root];
    for (const node of queue) {
        for (const [character, child] of node.next) {
            let fail = node.fail;
            while (fail !== undefined && !fail.next.has(character)) {
                fail = fail.fail;
            }

            child.fail = fail?.next.get(character) ?? root;
            child.shorter =
                child.fail.match === undefined
                    ? child.fail.shorter
                    : child.fail;
            queue.push(child);
        }
    }

    return root;
}

/** An empty automaton state. */
function createSearchNode(): SearchNodeType {
    return {
        next: new Map(),
        fail: undefined,
        match: undefined,
        shorter: undefined,
    };
}

/** The length of the longest search that starts at each index of `text`. */
function findLongestMatches(
    text: string,
    root: SearchNodeType,
): (SearchNodeType | undefined)[] {
    const longestAt: (SearchNodeType | undefined)[] = Array.from({
        length: text.length,
    });
    let node = root;
    for (let index = text.length - 1; index >= 0; index -= 1) {
        const character = text.charAt(index);
        while (node.fail !== undefined && !node.next.has(character)) {
            node = node.fail;
        }

        node = node.next.get(character) ?? root;
        longestAt[index] = node.match === undefined ? node.shorter : node;
    }

    return longestAt;
}

/** The longest match at `cursor` that starts and ends on a boundary, or `0`. */
function acceptedLength({
    longestAt,
    cursor,
    isBoundary,
}: {
    longestAt: readonly (SearchNodeType | undefined)[];
    cursor: number;
    isBoundary: (index: number) => boolean;
}): number {
    if (!isBoundary(cursor)) return 0;

    let node = longestAt[cursor];
    while (node !== undefined) {
        const length = node.match;
        if (length !== undefined && isBoundary(cursor + length)) return length;
        node = node.shorter;
    }

    return 0;
}
