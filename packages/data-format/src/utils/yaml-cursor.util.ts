import type { YamlValueType } from "../types/yaml-value.type.js";

/** Where the reader is in a text, and what it has collected on the way. */
export type YamlCursorType = {
    /** The text, with `\n` as its only line break. */
    text: string;
    /** The index of the next character. */
    position: number;
    /** The index where the current line starts. */
    lineStart: number;
    /** The number of the current line, from 1. */
    line: number;
    /** The line where the innermost open `[]` or `{}` starts. */
    flowLine: number;
    /** The spaces before the current content line, or -1 at a document end. */
    indent: number;
    /** Whether a tab stands before the content of the current line. */
    hasTabIndent: boolean;
    /** How many lists and maps are open. */
    depth: number;
    /** The deepest level reached, to measure what an anchor holds. */
    deepest: number;
    /** The size of all values read so far. */
    size: number;
    /** The size that aliases have added. */
    aliasSize: number;
    /** The anchored values; `null` while the value is still being read. */
    anchors: Map<string, YamlAnchorType | null>;
    /** Whether `<<` merges maps. */
    hasMergeKeys: boolean;
};

/** An anchored value and what it costs to repeat it. */
export type YamlAnchorType = {
    /** The value. */
    value: YamlValueType;
    /** Its size. */
    size: number;
    /** How many levels of lists and maps it holds. */
    height: number;
};

/** A text that is not read, with the line that stops it. */
export class YamlRefusal extends Error {
    /** The line number, from 1. */
    readonly line: number;

    constructor(reason: string, line: number) {
        super(reason);
        this.line = line;
    }
}

/** Characters that a YAML text may hold only inside quotes. */
const quotedOnlyPattern = /[\x7F-\x84\x86-\x9F\uFEFF\uFFFE\uFFFF]/;

/** Creates a cursor at the start of a text. */
export function createCursor(
    text: string,
    hasMergeKeys: boolean,
): YamlCursorType {
    return {
        text,
        position: 0,
        lineStart: 0,
        line: 1,
        flowLine: 1,
        indent: -1,
        hasTabIndent: false,
        depth: 0,
        deepest: 0,
        size: 0,
        aliasSize: 0,
        anchors: new Map(),
        hasMergeKeys,
    };
}

/**
 * Stops the reading with a reason. `line` is the line of what is wrong, when
 * the reader has moved past it.
 */
export function refuse(
    cursor: YamlCursorType,
    reason: string,
    line: number = cursor.line,
): never {
    throw new YamlRefusal(reason, line);
}

/** Reports whether a character is a space or a tab. */
export function isSpace(character: string | undefined): boolean {
    return character === " " || character === "\t";
}

/** Reports whether a character is a space, a tab, a line break or the end. */
export function isBlank(character: string | undefined): boolean {
    return isSpace(character) || character === "\n" || character === undefined;
}

/** Reports whether a character is one of `,[]{}`. */
export function isFlowMark(character: string | undefined): boolean {
    return (
        character === "," ||
        character === "[" ||
        character === "]" ||
        character === "{" ||
        character === "}"
    );
}

/** Reports whether `---` or `...` stands at a position as a document mark. */
export function isDocumentMark(text: string, position: number): boolean {
    return (
        (text.startsWith("---", position) ||
            text.startsWith("...", position)) &&
        isBlank(text[position + 3])
    );
}

/** Moves past the spaces and tabs of the current line. */
export function skipSpaces(cursor: YamlCursorType): void {
    while (isSpace(cursor.text[cursor.position])) cursor.position++;
}

/** Moves past the line break at the current position. */
export function takeBreak(cursor: YamlCursorType): void {
    cursor.position++;
    cursor.line++;
    cursor.lineStart = cursor.position;
}

/** Moves past the rest of the line, without its break. */
export function skipLine(cursor: YamlCursorType): void {
    const end = cursor.text.indexOf("\n", cursor.position);
    cursor.position = end === -1 ? cursor.text.length : end;
}

/** Moves past a comment, which needs a space or a line start before `#`. */
export function skipComment(cursor: YamlCursorType): void {
    if (cursor.text[cursor.position] !== "#") return;
    if (
        cursor.position > cursor.lineStart &&
        !isSpace(cursor.text[cursor.position - 1])
    ) {
        refuse(cursor, "a comment needs a space before #");
    }

    const start = cursor.position;
    skipLine(cursor);
    checkPrintable(cursor, cursor.text.slice(start, cursor.position));
}

/**
 * Refuses a character that only quoted text may hold, such as `U+007F` or a
 * byte order mark.
 */
export function checkPrintable(cursor: YamlCursorType, text: string): void {
    const found = quotedOnlyPattern.exec(text);
    if (found !== null) refuseCharacter(cursor, found[0]);
}

/** Stops the reading because of a character. */
export function refuseCharacter(
    cursor: YamlCursorType,
    character: string,
): never {
    const code = character.codePointAt(0)!.toString(16).toUpperCase();
    refuse(cursor, `the character U+${code.padStart(4, "0")} is not allowed`);
}

/** Reports whether only spaces or a comment are left on the line. */
export function isAtLineEnd(cursor: YamlCursorType): boolean {
    skipSpaces(cursor);
    const character = cursor.text[cursor.position];

    return character === "#" || character === "\n" || character === undefined;
}

/**
 * From a line start, moves to the next content, past empty and comment lines,
 * and records its indentation.
 */
export function skipToContent(cursor: YamlCursorType): void {
    for (;;) {
        const start = cursor.position;
        while (cursor.text[cursor.position] === " ") cursor.position++;
        const indent = cursor.position - start;
        const afterIndent = cursor.position;
        skipSpaces(cursor);
        skipComment(cursor);
        const character = cursor.text[cursor.position];
        if (character === "\n") {
            takeBreak(cursor);
            continue;
        }

        cursor.hasTabIndent = cursor.position > afterIndent;
        const isEnd =
            character === undefined ||
            (cursor.position === start && isDocumentMark(cursor.text, start));
        cursor.indent = isEnd ? -1 : indent;
        return;
    }
}

/** Requires that the line has ended, and moves to the next content. */
export function endLine(cursor: YamlCursorType): void {
    skipSpaces(cursor);
    skipComment(cursor);
    if (cursor.text[cursor.position] === "\n") {
        takeBreak(cursor);
        skipToContent(cursor);
    } else if (cursor.position >= cursor.text.length) {
        cursor.indent = -1;
    } else {
        refuse(cursor, "unexpected text after a value");
    }
}
