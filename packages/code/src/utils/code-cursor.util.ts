import type { CodeTokenKindType } from "../tokenize-code/tokenize-code.type.js";

/** One coloured stretch of a code. It starts where the one before it ends. */
export type CodeSpanType = {
    type: CodeTokenKindType;
    end: number;
};

/** The place a scanner has reached and the spans it has found so far. */
export type CodeCursorType = {
    code: string;
    index: number;
    spans: CodeSpanType[];
};

/** Makes a cursor at the start of `code`. */
export function createCodeCursor(code: string): CodeCursorType {
    return { code, index: 0, spans: [] };
}

/**
 * Moves the cursor to `end` and gives what it passed the type `type`. Joins
 * it to the span before when both have the same type.
 */
export function pushSpan(
    cursor: CodeCursorType,
    type: CodeTokenKindType,
    end: number,
): void {
    const stop = Math.min(end, cursor.code.length);
    if (stop <= cursor.index) return;
    const last = cursor.spans.at(-1);
    if (last?.type === type) last.end = stop;
    else cursor.spans.push({ type, end: stop });

    cursor.index = stop;
}

/** Passes one whole character, never half of a surrogate pair. */
export function pushCharacter(
    cursor: CodeCursorType,
    type: CodeTokenKindType = "plain",
): void {
    const point = cursor.code.codePointAt(cursor.index) ?? 0;
    pushSpan(cursor, type, cursor.index + (point > 0xffff ? 2 : 1));
}

/** Scans the text up to `end` as another language, and adds its spans. */
export function pushEmbedded(
    cursor: CodeCursorType,
    end: number,
    scan: (inner: CodeCursorType) => void,
): void {
    const start = cursor.index;
    const inner = createCodeCursor(cursor.code.slice(start, end));
    scan(inner);
    for (const span of inner.spans) {
        pushSpan(cursor, span.type, start + span.end);
    }
}

/**
 * Passes what the sticky `pattern` matches here. Says whether it matched. It
 * reads only where the match ends, which is much faster than its text.
 */
export function pushMatch(
    cursor: CodeCursorType,
    type: CodeTokenKindType,
    pattern: RegExp,
): boolean {
    pattern.lastIndex = cursor.index;
    if (!pattern.test(cursor.code)) return false;
    pushSpan(cursor, type, pattern.lastIndex);

    return true;
}

/** A kind of piece and the sticky pattern that finds it. */
export type CodePatternType = [type: CodeTokenKindType, pattern: RegExp];

/** Passes what the first pattern that matches here finds, if one does. */
export function pushFirstMatch(
    cursor: CodeCursorType,
    patterns: CodePatternType[],
): boolean {
    return patterns.some(([type, pattern]) => pushMatch(cursor, type, pattern));
}

/**
 * What the sticky `pattern` matches at `index`, or `undefined`. A pattern that
 * can read far and then fail starts with `^` instead, and gets a slice.
 */
export function matchAt(
    code: string,
    index: number,
    pattern: RegExp,
): string | undefined {
    pattern.lastIndex = index;

    return pattern.test(code)
        ? code.slice(index, pattern.lastIndex)
        : undefined;
}

/** The index of the next character that is not a space or a tab. */
export function skipSpaces(code: string, index: number): number {
    let next = index;
    while (code[next] === " " || code[next] === "\t") next += 1;

    return next;
}

/** The index of `text` from `index` on, or the end of the code. */
export function indexOrEnd(code: string, text: string, index: number): number {
    const found = code.indexOf(text, index);

    return found < 0 ? code.length : found;
}

/** The index of the line break that ends the line of `index`. */
export function findLineEnd(code: string, index: number): number {
    const end = indexOrEnd(code, "\n", index);

    return end > index && code.charAt(end - 1) === "\r" ? end - 1 : end;
}

/**
 * Passes the text after a `<<` mark: the lines before the one that starts
 * with `word`, and that word. `after` is a pattern of what may follow it.
 */
export function pushHereDocument(
    cursor: CodeCursorType,
    word: string,
    after: string,
): void {
    const pattern = new RegExp(`^[ \\t]*${word}${after}`, "gm");
    pattern.lastIndex = cursor.index;
    const end = pattern.exec(cursor.code);
    pushSpan(cursor, "string", end?.index ?? cursor.code.length);
    if (end) pushSpan(cursor, "operator", pattern.lastIndex);
}
