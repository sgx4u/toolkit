import {
    findLineEnd,
    matchAt,
    pushCharacter,
    pushFirstMatch,
    pushMatch,
    pushSpan,
    type CodeCursorType,
    type CodePatternType,
} from "./code-cursor.util.js";

const spacePattern = /\s+/y;
const patterns: CodePatternType[] = [
    ["meta", /(?<![^\n])(?:(?:---|\.\.\.)(?=\s|$)|%[A-Z][^\r\n]*)/y],
    ["comment", /(?<!\S)#[^\r\n]*/y],
    ["operator", /-(?=\s|$)/y],
    ["plain", /[?:](?=\s|$)|,/y],
    ["variable", /[&*][^\s,[\]{}]+/y],
    ["type", /![^\s,[\]{}]*/y],
];
const blockPattern =
    /[|>][+-]?\d?[+-]?(?=[ \t]*(?:#[^\n]*)?(?:\r?\n|$))[^\r\n]*/y;
/** What stands before the key of a line, with the `-` of a list item. */
const keyIndentPattern = /[ \t]*(?:-[ \t]+)*(?=[^\s|>-])|[ \t]*/y;
const quotedPattern = /"(?:\\[^]|[^"\\])*"?|'(?:''|[^'])*'?/y;
const keyEndPattern = /[ \t]*:(?=\s|$)/y;
const constantPattern = /^(?:true|false|null|yes|no|on|off|~)$/i;
const numberPattern =
    /^[+-]?(?:0x[\da-f]+|\d[\d_]*(?:\.\d*)?(?:e[+-]?\d+)?)$|^\d{4}-\d\d-\d\d/i;

/** Scans YAML line by line, without checking its structure. */
export function scanYaml(cursor: CodeCursorType): void {
    const { code } = cursor;
    /** How many `[` and `{` are open. */
    let depth = 0;
    let lineStart = 0;
    while (cursor.index < code.length) {
        const { index } = cursor;
        const character = code.charAt(index);
        if (pushMatch(cursor, "plain", spacePattern)) {
            const space = code.slice(index, cursor.index);
            if (space.includes("\n")) {
                lineStart = index + space.lastIndexOf("\n") + 1;
            }
        } else if ("[]{}".includes(character)) {
            depth = Math.max(0, depth + ("[{".includes(character) ? 1 : -1));
            pushSpan(cursor, "plain", index + 1);
        } else if (!depth && pushMatch(cursor, "operator", blockPattern)) {
            scanBlockText(cursor, lineStart);
        } else if (!pushFirstMatch(cursor, patterns)) {
            scanValue(cursor, depth > 0);
        }
    }
}

/** Scans the lines of a `|` or `>` text: those deeper than its key. */
function scanBlockText(cursor: CodeCursorType, lineStart: number): void {
    const { code } = cursor;
    const parent = matchAt(code, lineStart, keyIndentPattern)?.length ?? 0;
    const first = code.indexOf("\n", cursor.index) + 1;
    let last = 0;
    for (let start = first; start > 0; start = code.indexOf("\n", start) + 1) {
        const indent = countIndent(code, start);
        const end = findLineEnd(code, start);
        // A blank line belongs to the text only when more of it follows.
        if (start + indent >= end) continue;
        if (indent <= parent) break;
        last = end;
    }
    if (last > 0) {
        pushSpan(cursor, "plain", first);
        pushSpan(cursor, "string", last);
    }
}

/** How many spaces and tabs the line that starts at `start` begins with. */
function countIndent(code: string, start: number): number {
    return matchAt(code, start, /[ \t]*/y)?.length ?? 0;
}

/** Scans a key or a value. */
function scanValue(cursor: CodeCursorType, isInFlow: boolean): void {
    const { code, index } = cursor;
    const quoted = matchAt(code, index, quotedPattern);
    const end =
        quoted === undefined
            ? findPlainEnd(code, index, isInFlow)
            : index + quoted.length;
    const text = code.slice(index, end);
    if (!text) pushCharacter(cursor);
    else if (matchAt(code, end, keyEndPattern) !== undefined) {
        pushSpan(cursor, "property", end);
    } else if (constantPattern.test(text)) pushSpan(cursor, "constant", end);
    else pushSpan(cursor, numberPattern.test(text) ? "number" : "string", end);
}

/** The end of a value without quotes: before `: `, ` #` or the line end. */
function findPlainEnd(code: string, start: number, isInFlow: boolean): number {
    const text =
        matchAt(
            code,
            start,
            isInFlow
                ? /(?:[^\n:#,[\]{}]|:(?!\s|$)|(?<!\s)#)+/y
                : /(?:[^\n:#]|:(?!\s|$)|(?<!\s)#)+/y,
        ) ?? "";

    return start + text.trimEnd().length;
}
