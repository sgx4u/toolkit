import {
    matchAt,
    pushCharacter,
    pushFirstMatch,
    pushMatch,
    pushSpan,
} from "./code-cursor.util.js";
import type { CodeCursorType, CodePatternType } from "./code-cursor.util.js";

/** What stands here: a selector, a property name, or a value or at-rule. */
type PlaceType = "start" | "selector" | "name" | "value";

const gapPatterns: CodePatternType[] = [
    ["plain", /\s+/y],
    ["comment", /\/\*[^]*?(?:\*\/|$)|\/\/[^\r\n]*/y],
];
const sharedPatterns: CodePatternType[] = [
    ["string", /"(?:\\[^]|[^"\\\n])*"?|'(?:\\[^]|[^'\\\n])*'?/y],
    ["variable", /(?:\$|--)[\p{L}\p{N}_-]+|#\{[^{}]*\}/uy],
];
const patternsByPlace: Record<PlaceType, CodePatternType[]> = {
    start: [],
    selector: [
        ["type", /[.#%](?:[\p{L}\p{N}_-]|\\[^\n])+/uy],
        ["keyword", /::?[a-zA-Z-]+/y],
        ["attribute", /(?<=\[)[\w-]+/y],
        ["tag", /[\p{L}\p{N}_-]+/uy],
    ],
    name: [["property", /[\p{L}\p{N}_-]+/uy]],
    value: [
        [
            "number",
            /[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?(?:%|[a-zA-Z]*)/y,
        ],
        ["constant", /#[\da-fA-F]{3,8}(?![\w-])/y],
        ["keyword", /[!@][\w-]+/y],
    ],
};
const wordPattern = /[\p{L}\p{N}_-]+/uy;
const addressPattern = /[^)"'\s]+/y;

/** Scans CSS, with the `//` comments, `$` names and nesting of SCSS. */
export function scanCss(cursor: CodeCursorType): void {
    const { code } = cursor;
    let place: PlaceType = "start";
    while (cursor.index < code.length) {
        if (pushFirstMatch(cursor, gapPatterns)) continue;
        const { index } = cursor;
        const character = code.charAt(index);
        if ("{};".includes(character)) {
            pushSpan(cursor, "plain", index + 1);
            place = "start";
            continue;
        }
        if (place === "start") place = findPlace(code, index);
        if (place === "name" && character === ":") place = "value";
        else if (
            pushFirstMatch(cursor, sharedPatterns) ||
            pushFirstMatch(cursor, patternsByPlace[place]) ||
            scanValueWord(cursor)
        ) {
            continue;
        }

        pushCharacter(
            cursor,
            ">+~*/=|&".includes(character) ? "operator" : "plain",
        );
    }
}

/**
 * Tells what starts at `index`: a rule when a `{` comes first, and a
 * declaration when a `;` or a `}` does.
 */
function findPlace(code: string, index: number): PlaceType {
    if (code.charAt(index) === "@") return "value";
    const end = matchAt(code, index, /(?:#\{[^{}]*\}|[^{};])*[{};]?/y) ?? "";
    if (end.endsWith("{")) return "selector";

    // Text that is cut off, or has no `;`, is a declaration once it has a `:`.
    return /[:;}]/.test(end) ? "name" : "selector";
}

/** Scans a word of a value: a function with its `url`, or a plain word. */
function scanValueWord(cursor: CodeCursorType): boolean {
    const { code, index } = cursor;
    const word = matchAt(code, index, wordPattern);
    if (word === undefined) return false;
    const end = index + word.length;
    const isCall = code.charAt(end) === "(";
    pushSpan(cursor, isCall ? "function" : "plain", end);
    if (isCall && word.toLowerCase() === "url") {
        pushSpan(cursor, "plain", end + 1);
        pushMatch(cursor, "string", addressPattern);
    }

    return true;
}
