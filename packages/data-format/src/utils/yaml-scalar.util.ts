import {
    checkPrintable,
    isBlank,
    isDocumentMark,
    isFlowMark,
    isSpace,
    refuse,
    skipComment,
    skipLine,
    skipSpaces,
    takeBreak,
} from "./yaml-cursor.util.js";
import type { YamlCursorType } from "./yaml-cursor.util.js";

/** The escapes of double quoted text that stand for one character. */
const escapes: Record<string, string> = {
    "0": "\0",
    a: "\u0007",
    b: "\b",
    t: "\t",
    "\t": "\t",
    n: "\n",
    v: "\v",
    f: "\f",
    r: "\r",
    e: "\u001B",
    " ": " ",
    '"': '"',
    "/": "/",
    "\\": "\\",
    N: "\u0085",
    _: "\u00A0",
    L: "\u2028",
    P: "\u2029",
};

/** The number of hex digits after `\x`, `\u` and `\U`. */
const hexLengths: Record<string, number> = { x: 2, u: 4, U: 8 };

/** The marks that cannot start plain text. */
const startMarks = ",[]{}#&*!|>'\"%@`";

/**
 * Reads plain text, which may go on over more lines that are indented more
 * than `parentIndent`. It stops before the line break or what ends the text.
 */
export function readPlain(
    cursor: YamlCursorType,
    parentIndent: number,
    isFlow: boolean,
): string {
    const first = cursor.text[cursor.position]!;
    const second = cursor.text[cursor.position + 1];
    if (first === "?" && isBlank(second)) {
        refuse(cursor, "keys written with ? are not read");
    }

    if (
        startMarks.includes(first) ||
        ("-?:".includes(first) &&
            (isBlank(second) || (isFlow && isFlowMark(second))))
    ) {
        refuse(cursor, `plain text cannot start with ${first}`);
    }

    let value = readPlainLine(cursor, isFlow);
    for (;;) {
        const breaks = takeContinuation(cursor, parentIndent, isFlow);
        if (breaks === 0) break;
        value += breaks === 1 ? " " : "\n".repeat(breaks - 1);
        value += readPlainLine(cursor, isFlow);
    }

    return value;
}

/** Reads one line of plain text, without the spaces at its end. */
function readPlainLine(cursor: YamlCursorType, isFlow: boolean): string {
    const { text } = cursor;
    const start = cursor.position;
    let end = start;
    let position = start;
    for (; position < text.length; position++) {
        const character = text[position]!;
        if (character === "\n") break;
        if (isSpace(character)) continue;
        if (character === "#" && isSpace(text[position - 1])) break;
        if (isFlow && isFlowMark(character)) break;
        if (character === ":") {
            const next = text[position + 1];
            if (isBlank(next) || (isFlow && isFlowMark(next))) break;
        }

        end = position + 1;
    }

    cursor.position = end;
    const line = text.slice(start, end);
    checkPrintable(cursor, line);

    return line;
}

/**
 * Moves to the next line of a plain text when there is one, and returns how
 * many line breaks it passed. Otherwise it returns 0 and does not move.
 */
function takeContinuation(
    cursor: YamlCursorType,
    parentIndent: number,
    isFlow: boolean,
): number {
    const { position, lineStart, line } = cursor;
    skipSpaces(cursor);
    let breaks = 0;
    let indent = 0;
    let tabLine: number | undefined;
    while (cursor.text[cursor.position] === "\n") {
        takeBreak(cursor);
        breaks++;
        while (cursor.text[cursor.position] === " ") cursor.position++;
        indent = cursor.position - cursor.lineStart;
        skipSpaces(cursor);
        if (isTabIndentedEmptyLine(cursor, indent, parentIndent)) {
            tabLine ??= cursor.line;
        }
    }

    const character = cursor.text[cursor.position];
    const next = cursor.text[cursor.position + 1];
    const isMore =
        breaks > 0 &&
        indent > parentIndent &&
        character !== undefined &&
        character !== "#" &&
        !(
            cursor.position === cursor.lineStart &&
            isDocumentMark(cursor.text, cursor.position)
        ) &&
        !(isFlow && isFlowMark(character)) &&
        !(character === ":" && (isBlank(next) || (isFlow && isFlowMark(next))));
    // Such a line is a fault only inside the text, not after its end.
    if (isMore && tabLine !== undefined) {
        refuse(cursor, "a tab cannot indent", tabLine);
    }

    if (isMore) return breaks;

    Object.assign(cursor, { position, lineStart, line });

    return 0;
}

/**
 * Reports whether the cursor ends an empty line that has a tab where the
 * spaces of the indentation belong.
 */
function isTabIndentedEmptyLine(
    cursor: YamlCursorType,
    indent: number,
    parentIndent: number,
): boolean {
    return (
        cursor.text[cursor.position] === "\n" &&
        indent <= parentIndent &&
        cursor.position - cursor.lineStart > indent
    );
}

/**
 * Reads single or double quoted text, which may go on over more lines that
 * are indented more than `parentIndent`.
 */
export function readQuoted(
    cursor: YamlCursorType,
    parentIndent: number,
): string {
    const quote = cursor.text[cursor.position]!;
    const openLine = cursor.line;
    cursor.position++;
    const parts: string[] = [];
    let start = cursor.position;
    for (;;) {
        const character = cursor.text[cursor.position];
        if (character === undefined) {
            refuse(cursor, "a quote is not closed", openLine);
        }

        if (character === quote) {
            parts.push(cursor.text.slice(start, cursor.position));
            cursor.position++;
            if (quote === "'" && cursor.text[cursor.position] === "'") {
                parts.push("'");
                cursor.position++;
                start = cursor.position;
                continue;
            }

            return parts.join("");
        }

        if (character === "\n") {
            parts.push(trimEnd(cursor.text, start, cursor.position));
            parts.push(foldQuotedBreak(cursor, parentIndent, openLine));
            start = cursor.position;
        } else if (quote === '"' && character === "\\") {
            parts.push(cursor.text.slice(start, cursor.position));
            parts.push(readEscape(cursor, parentIndent, openLine));
            start = cursor.position;
        } else {
            cursor.position++;
        }
    }
}

/** Takes a part of the text without the spaces and tabs at its end. */
function trimEnd(text: string, start: number, end: number): string {
    let last = end;
    while (last > start && isSpace(text[last - 1])) last--;

    return text.slice(start, last);
}

/** Moves to the next text of a quoted scalar and returns what the break means. */
function foldQuotedBreak(
    cursor: YamlCursorType,
    parentIndent: number,
    openLine: number,
): string {
    let breaks = 0;
    while (cursor.text[cursor.position] === "\n") {
        takeBreak(cursor);
        breaks++;
        if (isDocumentMark(cursor.text, cursor.position)) {
            refuse(
                cursor,
                "a quote is not closed before a document mark",
                openLine,
            );
        }

        while (cursor.text[cursor.position] === " ") cursor.position++;
        const indent = cursor.position - cursor.lineStart;
        skipSpaces(cursor);
        if (isTabIndentedEmptyLine(cursor, indent, parentIndent)) {
            refuse(cursor, "a tab cannot indent");
        }

        const character = cursor.text[cursor.position];
        // At the end of the text, the quote is what is wrong.
        if (
            character !== "\n" &&
            character !== undefined &&
            indent <= parentIndent
        ) {
            refuse(
                cursor,
                `a line of quoted text is not indented enough, in the quote opened on line ${openLine}`,
            );
        }
    }

    return breaks === 1 ? " " : "\n".repeat(breaks - 1);
}

/** Reads a backslash escape of double quoted text. */
function readEscape(
    cursor: YamlCursorType,
    parentIndent: number,
    openLine: number,
): string {
    const name = cursor.text[cursor.position + 1] ?? "";
    if (name === "\n") {
        cursor.position++;
        const folded = foldQuotedBreak(cursor, parentIndent, openLine);
        return folded === " " ? "" : folded;
    }

    cursor.position += 2;
    if (Object.hasOwn(escapes, name)) return escapes[name]!;

    const length = Object.hasOwn(hexLengths, name) ? hexLengths[name]! : 0;
    const digits = cursor.text.slice(cursor.position, cursor.position + length);
    const code = Number.parseInt(digits, 16);
    if (
        length === 0 ||
        digits.length !== length ||
        !/^[0-9a-fA-F]+$/.test(digits) ||
        code > 0x10ffff
    ) {
        refuse(cursor, "an escape in double quoted text is not valid");
    }

    cursor.position += length;

    return String.fromCodePoint(code);
}

/**
 * Reads a `|` or `>` block. It stops at the start of the first line that is
 * not part of the block.
 */
export function readBlockScalar(
    cursor: YamlCursorType,
    parentIndent: number,
): string {
    const isFolded = cursor.text[cursor.position] === ">";
    const headerLine = cursor.line;
    cursor.position++;
    const { chomping, indentMark } = readBlockHeader(cursor);
    if (indentMark > 0 && parentIndent < 0) {
        refuse(
            cursor,
            "an indentation mark on a top level block is not read",
            headerLine,
        );
    }

    const lines = readBlockLines(
        cursor,
        parentIndent,
        indentMark > 0 ? parentIndent + indentMark : undefined,
    );
    let last = lines.length;
    while (last > 0 && lines[last - 1] === "") last--;
    const content = lines.slice(0, last);
    const emptyLines = lines.length - last;
    const value = isFolded ? foldLines(content) : content.join("\n");
    if (last === 0) return chomping === "+" ? "\n".repeat(emptyLines) : "";
    if (chomping === "-") return value;

    // The end of the text counts as the break of the last line.
    return value + "\n".repeat(chomping === "+" ? emptyLines + 1 : 1);
}

/** Reads the marks after `|` or `>` and moves to the first line below. */
function readBlockHeader(cursor: YamlCursorType): {
    chomping: string;
    indentMark: number;
} {
    let chomping = "";
    let indentMark = 0;
    for (;;) {
        const character = cursor.text[cursor.position] ?? "";
        if ((character === "-" || character === "+") && chomping === "") {
            chomping = character;
        } else if (/^[1-9]$/.test(character) && indentMark === 0) {
            indentMark = Number(character);
        } else {
            break;
        }

        cursor.position++;
    }

    if (!isBlank(cursor.text[cursor.position])) {
        refuse(cursor, "the mark of a text block is not valid");
    }

    skipSpaces(cursor);
    skipComment(cursor);
    if (cursor.text[cursor.position] === "\n") takeBreak(cursor);
    else if (cursor.position < cursor.text.length) {
        refuse(cursor, "text cannot follow | or > on the same line");
    }

    return { chomping, indentMark };
}

/** Reads the lines of a block without their indentation; empty ones are `""`. */
function readBlockLines(
    cursor: YamlCursorType,
    parentIndent: number,
    givenIndent: number | undefined,
): string[] {
    const { text } = cursor;
    const lines: string[] = [];
    let indent = givenIndent;
    let widestEmpty = 0;
    let widestLine = 0;
    while (cursor.position < text.length) {
        const start = cursor.position;
        let position = start;
        while (
            text[position] === " " &&
            (indent === undefined || position - start < indent)
        ) {
            position++;
        }

        const spaces = position - start;
        const character = text[position];
        const isEmpty = character === "\n" || character === undefined;
        if (indent === undefined && !isEmpty) {
            if (spaces <= parentIndent) {
                if (character === "\t") refuse(cursor, "a tab cannot indent");
                break;
            }

            if (spaces === 0 && isDocumentMark(text, start)) break;
            if (widestEmpty > spaces) {
                refuse(
                    cursor,
                    "an empty line of a text block is too wide",
                    widestLine,
                );
            }

            indent = spaces;
        }

        if (indent === undefined) {
            if (spaces > widestEmpty) {
                widestEmpty = spaces;
                widestLine = cursor.line;
            }
        } else if (spaces < indent && !isEmpty) {
            if (character === "\t") refuse(cursor, "a tab cannot indent");
            break;
        } else if (indent === 0 && isDocumentMark(text, start)) {
            break;
        }

        cursor.position = position;
        skipLine(cursor);
        const line = text.slice(position, cursor.position);
        checkPrintable(cursor, line);
        const hasBreak = cursor.position < text.length;
        // After other lines, indentation alone at the end is not a line.
        if (line !== "" || hasBreak || lines.length === 0) lines.push(line);
        if (hasBreak) takeBreak(cursor);
    }

    return lines;
}

/** Joins the lines of a `>` block. */
function foldLines(lines: string[]): string {
    const parts: string[] = [];
    let previous: string | undefined;
    let empty = 0;
    for (const line of lines) {
        if (line === "") {
            empty++;
            continue;
        }

        if (previous === undefined) {
            parts.push("\n".repeat(empty));
        } else if (isSpace(previous[0]) || isSpace(line[0])) {
            parts.push("\n".repeat(empty + 1));
        } else {
            parts.push(empty === 0 ? " " : "\n".repeat(empty));
        }

        parts.push(line);
        previous = line;
        empty = 0;
    }

    return parts.join("");
}
