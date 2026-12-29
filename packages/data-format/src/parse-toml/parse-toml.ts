import { maximumDepth } from "../constants/depth.constant.js";
import { setOwnKey } from "../utils/record-keys.util.js";
import type {
    ParseTomlResultType,
    TomlTableType,
    TomlValueType,
} from "./parse-toml.type.js";

/** The text being read and the index of the next character. */
type CursorType = {
    text: string;
    position: number;
    /** The arrays that `[[ ]]` headers have made. */
    tableArrays: Set<TomlValueType[]>;
};

/**
 * How a table came to exist. A table with no state is closed, as `{ }` and
 * everything inside it is.
 */
type TableStateType = "implicit" | "defined" | "dotted";

/** The states of the tables that may still be added to. */
type TableStatesType = Map<TomlValueType, TableStateType>;

/** A table that key/value lines are added to, and how deep it is. */
type SectionType = { table: TomlTableType; depth: number };

/** A text that is not read, with the index that stops it. */
class TomlRefusal extends Error {
    readonly position: number;

    constructor(reason: string, position: number) {
        super(reason);
        this.position = position;
    }
}

/** Characters no TOML text may hold, not even in a comment. */
const forbiddenPattern =
    // eslint-disable-next-line no-control-regex
    /[\x00-\x08\x0B-\x1F\x7F]|\p{Surrogate}/u;
/** Sticky patterns that take the next run of one kind of character. */
const spacePattern = /[ \t]*/y;
const blankPattern = /[ \t\n]*/y;
const commentPattern = /#[^\n]*/y;
const bareKeyPattern = /[A-Za-z0-9_-]+/y;
const basicPattern = /[^"\\\n]*/y;
const multilineBasicPattern = /[^"\\]*/y;
const literalPattern = /[^'\n]*/y;
const multilineLiteralPattern = /[^']*/y;
const quotesPattern = /"+/y;
const apostrophesPattern = /'+/y;
const lineEndPattern = /[ \t]*\n[ \t\n]*/y;
const hexPattern = /[0-9A-Fa-f]*/y;
const tokenPattern = /[^ \t\n,[\]{}#="']*/y;
const datePattern =
    /(\d{4})-(\d\d)-(\d\d)(?:[Tt ](\d\d):(\d\d)(?::(\d\d)(\.\d+)?)?([Zz]|[+-](\d\d):(\d\d))?)?/y;
const timePattern = /(\d\d):(\d\d)(?::(\d\d)(\.\d+)?)?/y;
/** An `_` that does not stand between two digits, in each kind of number. */
const looseUnderscorePattern = /_(?!\d)|(?<!\d)_/;
const looseHexUnderscorePattern = /_(?![\dA-Fa-f])|(?<![\dA-Fa-f])_/;
/**
 * Whole tokens that are numbers, once their `_` are known to be between digits.
 * No group repeats: a repeated group overflows the stack on a long number.
 */
const integerPattern =
    /^(?:[+-]?(?:0|[1-9][\d_]*)|0x[\dA-Fa-f][\dA-Fa-f_]*|0o[0-7][0-7_]*|0b[01][01_]*)$/;
const floatPattern =
    /^[+-]?(?:0|[1-9][\d_]*)(?:\.\d[\d_]*(?:[Ee][+-]?\d[\d_]*)?|[Ee][+-]?\d[\d_]*)$/;
const specialFloatPattern = /^([+-]?)(inf|nan)$/;

/** The escapes that stand for one fixed character. */
const escapes: Record<string, string> = {
    b: "\b",
    t: "\t",
    n: "\n",
    f: "\f",
    r: "\r",
    e: "\x1B",
    '"': '"',
    "\\": "\\",
};
/** How many hexadecimal digits each numbered escape takes. */
const hexEscapeLengths: Record<string, number> = { x: 2, u: 4, U: 8 };

/**
 * Reads a TOML document as TOML 1.1 reads it, or says why it does not.
 *
 * Every valid TOML 1.0 document is valid 1.1. Two types are not kept: a date
 * or a time becomes text, and a float such as `1.0` becomes the number `1`.
 * Dates and times are written one way, with `T` between date and time, a
 * capital `Z` and `:00` for missing seconds; the offset and the digits of a
 * fraction stay as written. `inf` and `nan` become `Infinity` and `NaN`.
 * `__proto__` is an ordinary own key. One leading byte order mark is skipped.
 *
 * A text it cannot read is refused, not read in part: one that is not TOML, an
 * integer outside the safe integer range, a float too large for a number, an
 * impossible date, hour 24, second 60 and nesting deeper than 500 levels,
 * which counts tables, arrays and the parts of a key. Nothing throws.
 *
 * @example
 * parseToml('[package]\nname = "app"\nedition = 2024');
 * // { success: true, value: { package: { name: "app", edition: 2024 } } }
 * parseToml("a = 1\na = 2");
 * // { success: false, reason: 'the key "a" is repeated', line: 2 }
 * parseToml("when = 1979-05-27 07:32z");
 * // { success: true, value: { when: "1979-05-27T07:32:00Z" } }
 * @see {@link formatToml} Writes a value as TOML.
 */
export function parseToml(text: string): ParseTomlResultType {
    const source = (
        text.startsWith("\uFEFF") ? text.slice(1) : text
    ).replaceAll("\r\n", "\n");
    const cursor: CursorType = {
        text: source,
        position: 0,
        tableArrays: new Set(),
    };

    try {
        return { success: true, value: readDocument(cursor) };
    } catch (error) {
        if (!(error instanceof TomlRefusal)) throw error;

        const line = source.slice(0, error.position).split("\n").length;
        return { success: false, reason: error.message, line };
    }
}

/** Reads every line of the text into the root table. */
function readDocument(cursor: CursorType): TomlTableType {
    const found = forbiddenPattern.exec(cursor.text);
    if (found !== null) {
        const code = found[0].charCodeAt(0).toString(16).toUpperCase();
        const reason = `the character U+${code.padStart(4, "0")} is not allowed`;
        refuse(cursor, reason, found.index);
    }

    const root: TomlTableType = {};
    const states: TableStatesType = new Map();
    let section: SectionType = { table: root, depth: 1 };
    while (cursor.position < cursor.text.length) {
        take(cursor, spacePattern);
        const character = cursor.text[cursor.position];
        if (character === "[") {
            section = readHeader(cursor, root, states);
        } else if (
            character !== undefined &&
            character !== "#" &&
            character !== "\n"
        ) {
            readKeyValue(cursor, section, states);
        }

        take(cursor, spacePattern);
        take(cursor, commentPattern);
        if (cursor.position < cursor.text.length) {
            expect(cursor, "\n", "the end of the line is expected");
        }
    }

    return root;
}

/** Stops the reading with a reason, at an index of the text. */
function refuse(
    cursor: CursorType,
    reason: string,
    position: number = cursor.position,
): never {
    throw new TomlRefusal(reason, position);
}

/** Takes what a sticky pattern matches at the position, possibly nothing. */
function take(cursor: CursorType, pattern: RegExp): string {
    pattern.lastIndex = cursor.position;
    const found = pattern.exec(cursor.text)?.[0] ?? "";
    cursor.position += found.length;

    return found;
}

/** Reads a `[table]` or `[[table]]` header and returns the table it opens. */
function readHeader(
    cursor: CursorType,
    root: TomlTableType,
    states: TableStatesType,
): SectionType {
    const start = cursor.position;
    const isArray = cursor.text[start + 1] === "[";
    cursor.position += isArray ? 2 : 1;
    const keys = readKeys(cursor);
    const close = isArray ? "]]" : "]";
    if (!cursor.text.startsWith(close, cursor.position)) {
        refuse(cursor, `${close} is expected after the table name`);
    }

    cursor.position += close.length;

    const last = keys.pop()!;
    let table = root;
    let depth = 1;
    for (const key of keys) {
        let child = getOwn(table, key);
        if (child === undefined) {
            child = {};
            states.set(child, "implicit");
            setOwnKey(table, key, child);
        } else if (Array.isArray(child) && cursor.tableArrays.has(child)) {
            child = child[child.length - 1]!;
            depth++;
        } else if (!states.has(child)) {
            refuse(
                cursor,
                `the key ${JSON.stringify(key)} is already a value, not a table that a header may add to`,
                start,
            );
        }

        table = child as TomlTableType;
        depth++;
    }

    const existing = getOwn(table, last);
    let opened: TomlTableType;
    if (isArray) {
        const array = existing ?? [];
        if (!Array.isArray(array)) refuseRepeat(cursor, "key", last, start);
        if (existing === undefined) {
            cursor.tableArrays.add(array);
            setOwnKey(table, last, array);
        } else if (!cursor.tableArrays.has(array)) {
            refuseRepeat(cursor, "key", last, start);
        }

        opened = {};
        array.push(opened);
        states.set(opened, "defined");
        depth += 2;
    } else {
        if (existing !== undefined && states.get(existing) !== "implicit") {
            refuseRepeat(cursor, "table", last, start);
        }

        opened = (existing ?? {}) as TomlTableType;
        if (existing === undefined) setOwnKey(table, last, opened);
        states.set(opened, "defined");
        depth++;
    }

    checkDepth(cursor, depth);

    return { table: opened, depth };
}

/**
 * Reads `key = value` into a table. A dotted key may pass through a table that
 * has not been defined yet, which defines it.
 */
function readKeyValue(
    cursor: CursorType,
    section: SectionType,
    states: TableStatesType,
): void {
    const start = cursor.position;
    const keys = readKeys(cursor);
    expect(cursor, "=", "= is expected after the key");
    const last = keys.pop()!;
    let { table, depth } = section;
    for (const key of keys) {
        let child = getOwn(table, key);
        if (child === undefined) {
            child = {};
            setOwnKey(table, key, child);
        } else {
            const state = states.get(child);
            if (state !== "dotted" && state !== "implicit") {
                refuse(
                    cursor,
                    `the key ${JSON.stringify(key)} is already defined, so a dotted key cannot add to it`,
                    start,
                );
            }
        }

        states.set(child, "dotted");
        table = child as TomlTableType;
        checkDepth(cursor, ++depth);
    }

    if (Object.hasOwn(table, last)) refuseRepeat(cursor, "key", last, start);

    take(cursor, spacePattern);
    setOwnKey(table, last, readValue(cursor, depth));
}

/** Reads a key of one or more parts, and the spaces around them. */
function readKeys(cursor: CursorType): string[] {
    const keys: string[] = [];
    for (;;) {
        take(cursor, spacePattern);
        const character = cursor.text[cursor.position];
        if (character === '"' || character === "'") {
            if (cursor.text.startsWith(character.repeat(3), cursor.position)) {
                refuse(cursor, "a key cannot be a multi-line string");
            }

            keys.push(readString(cursor));
        } else {
            const bare = take(cursor, bareKeyPattern);
            if (bare === "") refuse(cursor, "a key is expected");
            keys.push(bare);
        }

        checkDepth(cursor, keys.length);

        take(cursor, spacePattern);
        if (cursor.text[cursor.position] !== ".") return keys;
        cursor.position++;
    }
}

/** Reads a value. `depth` is that of the table or array that holds it. */
function readValue(cursor: CursorType, depth: number): TomlValueType {
    const character = cursor.text[cursor.position];
    if (character === '"' || character === "'") return readString(cursor);
    if (character === "[") return readArray(cursor, depth + 1);
    if (character === "{") return readInlineTable(cursor, depth + 1);

    const start = cursor.position;
    const value = readDateTime(cursor) ?? readToken(cursor);
    if (!/^[ \t\n,\]}#]?$/.test(cursor.text[cursor.position] ?? "")) {
        refuse(cursor, "this is not a value", start);
    }

    return value;
}

/** Reads any of the four kinds of string. */
function readString(cursor: CursorType): string {
    const quote = cursor.text[cursor.position]!;
    const isBasic = quote === '"';
    const isMultiline = cursor.text.startsWith(
        quote.repeat(3),
        cursor.position,
    );
    const start = cursor.position;
    cursor.position += isMultiline ? 3 : 1;
    if (isMultiline && cursor.text[cursor.position] === "\n") {
        cursor.position++;
    }

    const plain = isBasic
        ? isMultiline
            ? multilineBasicPattern
            : basicPattern
        : isMultiline
          ? multilineLiteralPattern
          : literalPattern;
    let value = "";
    for (;;) {
        value += take(cursor, plain);
        const character = cursor.text[cursor.position];
        if (character === "\\") {
            value += readEscape(cursor, isMultiline);
        } else if (character !== quote) {
            refuse(
                cursor,
                "the string is not closed",
                isMultiline ? start : cursor.position,
            );
        } else if (!isMultiline) {
            cursor.position++;
            return value;
        } else {
            const count = take(
                cursor,
                isBasic ? quotesPattern : apostrophesPattern,
            ).length;
            if (count > 5) refuse(cursor, "too many quotes in a row");
            if (count >= 3) return value + quote.repeat(count - 3);
            value += quote.repeat(count);
        }
    }
}

/** Reads an escape of a basic string, or a `\` that ends a line. */
function readEscape(cursor: CursorType, isMultiline: boolean): string {
    const start = cursor.position++;
    if (isMultiline && take(cursor, lineEndPattern) !== "") return "";

    const letter = cursor.text[cursor.position++] ?? "";
    if (Object.hasOwn(escapes, letter)) return escapes[letter]!;
    if (!Object.hasOwn(hexEscapeLengths, letter)) {
        refuse(cursor, "this escape is not part of TOML", start);
    }

    const length = hexEscapeLengths[letter]!;
    hexPattern.lastIndex = cursor.position;
    const digits = hexPattern.exec(cursor.text)![0].slice(0, length);
    const code = Number.parseInt(digits, 16);
    if (
        digits.length < length ||
        code > 0x10ffff ||
        (code >= 0xd800 && code <= 0xdfff)
    ) {
        refuse(cursor, "this escape does not give a character", start);
    }

    cursor.position += length;

    return String.fromCodePoint(code);
}

/** Reads an array, which may run over several lines and hold comments. */
function readArray(cursor: CursorType, depth: number): TomlValueType[] {
    const start = cursor.position++;
    checkDepth(cursor, depth);

    const array: TomlValueType[] = [];
    while (!readClose(cursor, "]", start)) {
        array.push(readValue(cursor, depth));
        readSeparator(cursor, "]");
    }

    return array;
}

/** Reads a `{ }` table, which is closed once it is read. */
function readInlineTable(cursor: CursorType, depth: number): TomlTableType {
    const start = cursor.position++;
    checkDepth(cursor, depth);

    const table: TomlTableType = {};
    const states: TableStatesType = new Map();
    while (!readClose(cursor, "}", start)) {
        readKeyValue(cursor, { table, depth }, states);
        readSeparator(cursor, "}");
    }

    return table;
}

/**
 * Moves past blank lines and comments inside `[]` or `{}`, and past the
 * closing mark when it is next, which it reports.
 */
function readClose(cursor: CursorType, close: string, start: number): boolean {
    skipBlankLines(cursor);
    if (cursor.position >= cursor.text.length) {
        refuse(cursor, `${cursor.text[start]} is not closed`, start);
    }
    if (cursor.text[cursor.position] !== close) return false;

    cursor.position++;

    return true;
}

/** Requires a `,` or the closing mark after an item, and takes a `,`. */
function readSeparator(cursor: CursorType, close: string): void {
    skipBlankLines(cursor);
    const character = cursor.text[cursor.position];
    if (character === ",") {
        cursor.position++;
    } else if (character !== close && character !== undefined) {
        refuse(cursor, `, or ${close} is expected`);
    }
}

/** Moves past spaces, line breaks and comments. */
function skipBlankLines(cursor: CursorType): void {
    do {
        take(cursor, blankPattern);
    } while (take(cursor, commentPattern) !== "");
}

/**
 * Reads a date, a time or both, and returns it in one form. Returns
 * `undefined` when none stands here.
 */
function readDateTime(cursor: CursorType): string | undefined {
    const start = cursor.position;
    datePattern.lastIndex = start;
    const date = datePattern.exec(cursor.text);
    if (date !== null) {
        const [found, year, month, day, hour, minute, second, fraction] = date;
        const offset = date[8];
        cursor.position += found.length;
        const isReal =
            Number(month) >= 1 &&
            Number(month) <= 12 &&
            Number(day) >= 1 &&
            Number(day) <= countDays(Number(year), Number(month));
        if (
            !isReal ||
            !isTime(hour, minute, second) ||
            !isTime(date[9], date[10])
        ) {
            refuse(cursor, "this date or time does not exist", start);
        }

        const calendarDate = `${year}-${month}-${day}`;
        if (hour === undefined) return calendarDate;
        return `${calendarDate}T${hour}:${minute}:${second ?? "00"}${fraction ?? ""}${offset?.toUpperCase() ?? ""}`;
    }

    timePattern.lastIndex = start;
    const time = timePattern.exec(cursor.text);
    if (time === null) return undefined;

    const [found, hour, minute, second, fraction] = time;
    cursor.position += found.length;
    if (!isTime(hour, minute, second)) {
        refuse(cursor, "this date or time does not exist", start);
    }

    return `${hour}:${minute}:${second ?? "00"}${fraction ?? ""}`;
}

/** Returns the number of days of a month, from 1 to 12. */
function countDays(year: number, month: number): number {
    if (month === 2) {
        const isLeap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
        return isLeap ? 29 : 28;
    }

    return month === 4 || month === 6 || month === 9 || month === 11 ? 30 : 31;
}

/** Reports whether the parts that are written are within a day. */
function isTime(hour = "0", minute = "0", second = "0"): boolean {
    return Number(hour) <= 23 && Number(minute) <= 59 && Number(second) <= 59;
}

/** Reads a boolean or a number. */
function readToken(cursor: CursorType): boolean | number {
    const start = cursor.position;
    const token = take(cursor, tokenPattern);
    if (token === "true") return true;
    if (token === "false") return false;

    const special = specialFloatPattern.exec(token);
    if (special !== null) {
        if (special[2] === "nan") return Number.NaN;
        return special[1] === "-" ? -Infinity : Infinity;
    }

    const loose = token.startsWith("0x")
        ? looseHexUnderscorePattern
        : looseUnderscorePattern;
    if (loose.test(token)) refuse(cursor, "this is not a value", start);

    if (integerPattern.test(token)) {
        const integer = Number(token.replaceAll("_", ""));
        if (!Number.isSafeInteger(integer)) {
            refuse(
                cursor,
                "the integer is outside the safe integer range",
                start,
            );
        }

        // An integer has no negative zero.
        return integer + 0;
    }

    if (!floatPattern.test(token)) {
        refuse(
            cursor,
            token === "" ? "a value is expected" : "this is not a value",
            start,
        );
    }

    const float = Number(token.replaceAll("_", ""));
    if (!Number.isFinite(float)) {
        refuse(cursor, "the number is too large for a float", start);
    }

    return float;
}

/** Requires one character and moves past it. */
function expect(cursor: CursorType, character: string, reason: string): void {
    if (cursor.text[cursor.position] !== character) refuse(cursor, reason);
    cursor.position++;
}

/** Returns the value of an own key, or `undefined`. */
function getOwn(table: TomlTableType, key: string): TomlValueType | undefined {
    return Object.hasOwn(table, key) ? table[key] : undefined;
}

/** Stops the reading because a key or a table is defined a second time. */
function refuseRepeat(
    cursor: CursorType,
    kind: "key" | "table",
    name: string,
    position: number,
): never {
    refuse(cursor, `the ${kind} ${JSON.stringify(name)} is repeated`, position);
}

/** Stops the reading when tables and arrays are nested too deep. */
function checkDepth(cursor: CursorType, depth: number): void {
    if (depth > maximumDepth) {
        refuse(cursor, `nesting is deeper than ${maximumDepth} levels`);
    }
}
