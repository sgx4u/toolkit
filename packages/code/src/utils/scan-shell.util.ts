import {
    findLineEnd,
    indexOrEnd,
    matchAt,
    pushCharacter,
    pushMatch,
    pushSpan,
    type CodeCursorType,
} from "./code-cursor.util.js";

const spacePattern = /[^\S\n]+|\\\r?\n/y;
const variablePattern = /\$(?:\{[^}\n]*\}?|[\p{L}_]\w*|[\d@*#?$!-])/uy;
const wordPattern = /(?:[^\s'"`$|&;()<>\\]|\\[^\n])+/y;
const assignmentPattern = /[\p{L}_]\w*(?:\[[^\]\s]*\])?(?=\+?=)/uy;
const hereDocumentPattern = /<<-?[ \t]*(["']?)([\w.-]+)\1/y;
const stringTextPattern = /(?:[^"\\$]|\\[^])+/y;
const keywordPattern =
    /^(?:case|do|done|elif|else|esac|fi|for|function|if|in|select|then|time|until|while|!|\[\[|\]\]|[{}])$/;
const builtinPattern =
    /^(?:alias|declare|eval|exec|exit|export|local|readonly|return|set|shift|source|trap|unset)$/;
/** Keywords after which a name or a value stands, and not a command. */
const keywordBeforeNamePattern = /^(?:case|for|function|in|select|\[\[)$/;

/** Scans a shell script, or commands as a manual shows them. */
export function scanShell(cursor: CodeCursorType): void {
    const { code } = cursor;
    /** The open strings and `$(…)` parts; a number counts open brackets. */
    const frames: ("string" | number)[] = [0];
    /** The words that end the texts started by `<<` on this line. */
    let hereDocuments: string[] = [];
    let isCommand = true;
    while (cursor.index < code.length) {
        const { index } = cursor;
        const frame = frames.at(-1)!;
        const character = code.charAt(index);
        if (code.startsWith("$(", index)) {
            pushSpan(cursor, "plain", index + 2);
            frames.push(0);
            isCommand = true;
            continue;
        }
        if (pushMatch(cursor, "variable", variablePattern)) {
            if (frame !== "string") isCommand = false;
            continue;
        }
        if (frame === "string") {
            if (pushMatch(cursor, "string", stringTextPattern)) continue;
            pushCharacter(cursor, "string");
            if (character === '"') frames.pop();
            continue;
        }
        if (pushMatch(cursor, "plain", spacePattern)) continue;
        const hereDocument = matchAt(code, index, hereDocumentPattern);
        if (character === "\n") {
            pushSpan(cursor, "plain", index + 1);
            for (const word of hereDocuments) scanHereDocument(cursor, word);
            hereDocuments = [];
            isCommand = true;
        } else if (
            character === "#" &&
            /^$|[\s;(]/.test(code.charAt(index - 1))
        ) {
            pushSpan(cursor, "comment", findLineEnd(code, index));
        } else if (character === "'") {
            pushSpan(cursor, "string", indexOrEnd(code, "'", index + 1) + 1);
            isCommand = false;
        } else if (character === '"') {
            pushSpan(cursor, "string", index + 1);
            frames.push("string");
            isCommand = false;
        } else if (hereDocument !== undefined && code[index + 2] !== "<") {
            pushSpan(cursor, "operator", index + hereDocument.length);
            hereDocuments.push(hereDocument.replace(/^<<-?[ \t]*|["']/g, ""));
        } else if (character === "(" || character === ")") {
            pushSpan(cursor, "plain", index + 1);
            if (character === "(") frames[frames.length - 1] = frame + 1;
            else if (frame > 0) frames[frames.length - 1] = frame - 1;
            else if (frames.length > 1) frames.pop();
            isCommand = character === "(";
        } else if ("|&;<>`".includes(character)) {
            pushSpan(cursor, "operator", index + 1);
            isCommand = !"<>".includes(character);
        } else isCommand = scanWord(cursor, isCommand);
    }
}

/** Scans the lines of a `<<` text up to the line that holds only `word`. */
function scanHereDocument(cursor: CodeCursorType, word: string): void {
    const { code } = cursor;
    let start = cursor.index;
    while (start < code.length) {
        const end = findLineEnd(code, start);
        if (code.slice(start, end).trim() === word) {
            pushSpan(cursor, "string", start);
            pushSpan(cursor, "operator", end);

            return;
        }
        start = indexOrEnd(code, "\n", start) + 1;
    }
    pushSpan(cursor, "string", code.length);
}

/**
 * Scans a word: a command, a flag, a variable that is set, or an argument.
 * Says whether a command still comes next.
 */
function scanWord(cursor: CodeCursorType, isCommand: boolean): boolean {
    const { code, index } = cursor;
    // The prompt of a manual, such as `$ npm test`.
    if (isCommand && code.startsWith("$ ", index)) {
        pushSpan(cursor, "meta", index + 1);

        return true;
    }
    if (pushMatch(cursor, "variable", assignmentPattern)) {
        pushSpan(cursor, "operator", indexOrEnd(code, "=", cursor.index) + 1);
        pushMatch(cursor, "plain", wordPattern);

        return isCommand;
    }
    const word = matchAt(code, index, wordPattern);
    if (word === undefined) {
        pushCharacter(cursor);

        return isCommand;
    }
    const end = index + word.length;
    if (
        word === "in" ||
        (keywordPattern.test(word) && (isCommand || word === "]]"))
    ) {
        pushSpan(cursor, "keyword", end);

        return !keywordBeforeNamePattern.test(word);
    }
    if (isCommand) {
        pushSpan(
            cursor,
            builtinPattern.test(word) ? "keyword" : "function",
            end,
        );
    } else if (/^--?[a-zA-Z]/.test(word)) {
        const equals = word.indexOf("=");
        pushSpan(cursor, "attribute", equals < 0 ? end : index + equals);
        pushSpan(cursor, "plain", end);
    } else pushSpan(cursor, /^\d+$/.test(word) ? "number" : "plain", end);

    return false;
}
