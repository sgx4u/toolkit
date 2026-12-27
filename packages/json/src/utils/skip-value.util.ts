import { closingQuotes } from "./json-reader.util.js";

/**
 * A walk over the rest of a broken value, to the bracket that matches its first
 * one. It may be fed text piece by piece.
 */
export type SkipType = {
    /** How many brackets are still open. The value has ended at 0. */
    depth: number;
    /** The bracket that ends the value. Without one, either kind does. */
    closer: string | undefined;
    /** The marks that close the string the walk is in, or `""` outside one. */
    closers: string;
    /** The space since a quote that may have closed the string. */
    gap: string | undefined;
    isEscaped: boolean;
    /**
     * Set for a string whose quote follows other text of an item, until its first
     * character: before a `,`, `:`, `}` or `]` that quote closed a string.
     */
    isDoubtful: boolean;
    comment: "" | "line" | "block";
    /** The last character outside strings, a space only after a string. */
    previous: string;
};

/**
 * Returns a walk that starts with `depth` brackets open, after the character
 * `before`, and ends at `closer`.
 */
export function createSkip(
    depth: number,
    before = "",
    closer?: string,
): SkipType {
    return {
        depth,
        closer,
        closers: "",
        gap: undefined,
        isEscaped: false,
        isDoubtful: false,
        comment: "",
        previous: before,
    };
}

/**
 * Walks `text` from `from` until the last open bracket closes or the text ends,
 * and returns the index it stopped at. Brackets of either kind are counted,
 * and those in a string or a comment are not.
 */
export function skipValue(skip: SkipType, text: string, from: number): number {
    let index = from;
    while (index < text.length && skip.depth > 0) {
        const character = text.charAt(index);
        if (!skip.closers || !readInString(skip, character)) {
            readOutside(skip, character);
        }

        index += 1;
    }

    return index;
}

/**
 * Reads one character of a string, and returns `false` when the string ended
 * before it. As the tolerant reader does, a quote closes the string only when
 * a `,`, `:`, `}`, `]` or, after a space, another quote follows, so a quote
 * that was not escaped stays inside.
 *
 * The reading may have failed inside a string, after a quote that it took for
 * the end. The walk then starts outside a string it is really in, and meets the
 * closing quote as an opening one, so that quote is told by what surrounds it.
 */
function readInString(skip: SkipType, character: string): boolean {
    if (skip.isDoubtful && !/\s/.test(character)) {
        skip.isDoubtful = false;
        if (/[,:}\]]/.test(character)) {
            skip.closers = "";
            return false;
        }
    }

    if (skip.gap !== undefined) {
        if (/\s/.test(character)) {
            skip.gap += character;
            return true;
        }

        const startsNext = skip.gap !== "" && closingQuotes.has(character);
        const isEnd = startsNext || /[,:}\]]/.test(character);
        skip.gap = undefined;
        if (isEnd) {
            skip.closers = "";
            skip.previous = " ";
            return false;
        }
    }

    if (skip.isEscaped) skip.isEscaped = false;
    else if (character === "\\") skip.isEscaped = true;
    else if (skip.closers.includes(character)) skip.gap = "";

    return true;
}

/** Reads one character that is outside every string. */
function readOutside(skip: SkipType, character: string): void {
    if (skip.comment === "line") {
        if (character === "\n") skip.comment = "";
        return;
    }

    if (skip.comment === "block") {
        if (skip.previous === "*" && character === "/") skip.comment = "";
        skip.previous = character;
        return;
    }

    if (skip.previous === "/" && (character === "/" || character === "*")) {
        skip.comment = character === "/" ? "line" : "block";
        skip.previous = "";
        return;
    }

    if (/\s/.test(character)) return;

    // Any quote but `"` opens a string only where an item starts, so that an
    // apostrophe in a word opens nothing. Neither does a quote right after the
    // one that the walk starts after, as in `"tags"": 1` or `"tags"" [1]`.
    const closers = closingQuotes.get(character);
    const isDoubled = character === '"' && skip.previous === '"';
    const startsItem = character === '"' || /[[{,:]/.test(skip.previous);
    if (closers && startsItem && !isDoubled) {
        skip.closers = closers;
        // A `\\` is the one before each quote of escaped JSON.
        skip.isDoubtful = !/^$|[\s[{,:/\\]/.test(skip.previous);
    } else if (character === "{" || character === "[") {
        skip.depth += 1;
    } else if (character === "}" || character === "]") {
        // A last closer of the other kind is one too many, as in `[1, "a": 2}]`.
        const isExtra = skip.depth === 1 && character !== skip.closer;
        if (!skip.closer || !isExtra) skip.depth -= 1;
    }

    skip.previous = character;
}
