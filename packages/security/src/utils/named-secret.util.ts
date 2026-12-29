import type { RedactionRangeType } from "../types/redaction.type.js";
import { countEscapeCharacters } from "./boundary.util.js";
import { isSensitiveName, normalizeName } from "./sensitive-name.util.js";

// A name and, after it, the mark that gives it a value (`name=`, `"name": `),
// or a `--name` command-line flag and the space before its value. The name can
// only be entered at its start, so the expression is linear.
export const namedSecretShape: RegExp =
    /(?<![\w.[\]-])(?:[\w.[\]-]+(?=((?:\\?["'`])?\]?[ \t]*(?::=|=>|\??:(?!:|\/\/)|=(?![=>]))[ \t]*))|--[\w-]+(?=([ \t]+)(?![-=:|<>&;\s])))/g;

// The most of one value that is hidden, which bounds what a stream holds back.
const longestValue = 65_536;
// A YAML tag or anchor written before a value, which stays.
const yamlProperty =
    /(?:!!(?:str|binary)|!vault|&[A-Za-z_][\w-]{0,64})[ \t]+(?![\s=&|?+*/<-])|(?:!!(?:str|binary)|!vault|&[A-Za-z_][\w-]{0,64})[ \t]+(?=[|>][1-9+-]{0,2}[ \t]*\r?\n)/y;
// The start of an object, whose own names are read instead, or a whole `<…>`
// written in the place of a value.
const containerStart =
    /\{(?=["'`{[\]}\s]|$|[A-Za-z_$][\w$]{0,63}[ \t]*:[\s"'`{[])|<[^<>\r\n]{0,100}>(?=[\s"'`,;]|$)/y;
// The start of a list: before a quoted or nested item, a space or `]`.
const listStart = /\[(?=["'`[\]\s]|\\"|(?:[bBrRuUfF]{1,2}|[@$]{1,2})["']|$)/y;
// The start of a list of plain items, which its first comma tells from a value
// that starts with `[`.
const plainListStart = /\[[^\s,;&[\]{}"'`\\<>]{1,100},/y;
const plainItem = /[^\s,[\]{}"'`]+/y;
// What follows an item of a list. A name is followed by `:` or `=` instead.
const itemEnd = /\s*(?=[,\]]|$)/y;
// A string type written between a name and its value: `password: string = x`.
const typeAnnotation =
    /(?:&(?:'static )?str|Optional\[(?:str|SecretStr)\]|SecretStr|[Ss]tring\??|str)(?:[ \t]*\|[ \t]*(?:null|undefined|None))*[ \t]*=(?![=>])[ \t]*/y;
// The prefix of a string, as in `r"x"`, `b'x'` or `@"x"`, which belongs to the
// quote that opens it. A quote that closes an outer string does not count.
const quotePrefix =
    /(?:[rR][bBfF]|[bBfF][rR]|\$@|@\$|[bBrRuUfF@$])(?=(?:\\"|["'])(?![\s,;&)\]}]|$))/y;
// Three quotes that open a string, as Python and TOML write them.
const tripleQuote = /(["'])\1\1(?!\1)/y;
const authorizationScheme = /(?:bearer|basic|token|apikey)[ \t]+/iy;
// The body of a value in quotes, to the closing quote or the line end.
// Written without a repeated choice, which overflows the stack on a long value.
// The group per escape still does after some millions of escapes.
const doubleQuoted = /[^"\\\r\n]*(?:\\.[^"\\\r\n]*)*/y;
// A quote doubled inside a value, as SQL and YAML write it, does not end it.
const singleQuoted = /[^'\\\r\n]*(?:(?:\\.|''(?![\s,;)\]}]|$))[^'\\\r\n]*)*/y;
// Inside three quotes, two in a row are no doubled quote.
const tripleSingleQuoted = /[^'\\\r\n]*(?:\\.[^'\\\r\n]*)*/y;
const backtickQuoted = /[^`\\\r\n]*(?:\\.[^`\\\r\n]*)*/y;
const quotedBodies: Record<string, RegExp> = {
    '"': doubleQuoted,
    "'": singleQuoted,
    "`": backtickQuoted,
};
// The same inside an escaped text, where the quotes are written `\"`.
const escapedQuoted =
    /[^"\\\r\n]*(?:(?:\\\\(?:\\")?|\\[^"\\\r\n])[^"\\\r\n]*)*/y;
const unquoted = /[^\s;&,]*/y;
// The 12 to 25 words that recover a wallet, which are often written without
// quotes. Fewer words are no such phrase, so the first ends the value.
const recoveryWords = /[\p{L}\p{M}]+(?:[ \t]+[\p{L}\p{M}]+){11,24}/uy;
const restOfLine = /[^\r\n]*/y;
// The same, up to the quote that opened a header, past escaped and doubled
// quotes. `;` separates cookies, so a doubled quote before it goes on. Reading
// the line and then looking for the quote takes quadratic time on a line of
// many headers.
const restBeforeDoubleQuote =
    /[^"\\\r\n]*(?:(?:\\.|""(?![\s,)\]}]|$))[^"\\\r\n]*)*/y;
const restBeforeSingleQuote =
    /[^'\\\r\n]*(?:(?:\\.|''(?![\s,)\]}]|$))[^'\\\r\n]*)*/y;
// `name="value"` credentials, as Digest and `Token token="x"` write them. The
// `=` that pads Base64 is not one.
const parameterStart = /[A-Za-z_][\w-]{0,64}=(?=\\*["']?[^=\s"'\\,])/y;
// The line that opens a YAML block value: `|` or `>` and its indicators.
const blockHeader = /[|>](?:[1-9][+-]?|[+-][1-9]?)?[ \t]*(?:#[^\r\n]*)?\r?\n/y;
const indentedLine = /( *)([^\r\n]*)\r?\n?/y;
// A YAML value written alone on the line after its name: one word or a quoted
// text. A key, a list item or the start of a collection is none.
const nextLineValue =
    /\r?\n( +)("[^"\r\n]*"|'[^'\r\n]*'|(?![-{[#&*|>!<"'])\S+(?<![:,{([]))[ \t]*(?=\r?\n|$)/y;
// A line after a name that the end of the text may have cut short.
const openValueLine = /[ \t]*\r?\n(?:[ \t]*\r?\n)*[^\r\n]*\r?$/y;
// What may follow a name whose value is a YAML list on the lines below it.
const dashListHeader =
    /(?:(?:&[A-Za-z_][\w-]{0,64}|!!seq)[ \t]*){0,2}(?:#[^\r\n]*)?\r?\n/y;
// The `- ` that starts an item, or several of lists inside a list.
const itemDashes = /(?:-(?:[ \t]+|$))+/y;
// What may follow a quoted item on its line.
const afterItem = /[ \t]*(?:#[^\r\n]*)?(?=\r?\n|$)/y;
// Values that say there is no secret: a switch or nothing.
const emptyWord = /^(?:true|false|null|undefined|nil|none)$/i;
// The start of a variable with a written default, which is read on its own:
// `${NAME:-x}` or `${NAME-x}`, and `${NAME:x}` as Spring writes it.
const defaultStart =
    /^\$\{(?:[A-Za-z_][\w.]{0,100}:[-=]|[A-Z_][A-Z\d_]{0,100}(?:[-=]|:(?![?+]))|[\w-]+(?:\.[\w-]+)+:(?![?+]))/;
// A variable, a template, a mask or a placeholder written instead of a value.
const stand =
    /^(?:\*+|#|[|>][+-]?|<[^<>\r\n]{0,100}>|\[(?:REDACTED|[^[\]a-z]{1,100}_\d{1,15})\]|\{\{[^{}]*\}\}|\$\{\{.*|\$\(.*|\$\{[^{}]*\}|\$[A-Z_][A-Z\d_]*|%[A-Z_][A-Z\d_]*%|(?:process\.env|import\.meta\.env)(?:\.\w+|\[["']?\w+["']?\])?)$/;

/**
 * Where one value sits, or the `[` of a list, and how it is written: `"bare"`
 * is a run without quotes, `"words"` the words that recover a wallet, and
 * `"whole"` a value whose end is certain, such as one in quotes.
 */
type ValueType = RedactionRangeType & {
    form: "list" | "bare" | "words" | "whole";
};

/**
 * Finds the values written after a secret name, left to right: after `=` or
 * `:`, or after a `--name` flag. `moreNames` are normalized names. The items of
 * a list are found one by one. Where each list and YAML block value stands is
 * added to `lists`, since a stream holds it until it ends.
 *
 * @example
 * findNamedSecrets("user=bob password=hunter2") // [{ start: 18, end: 25 }]
 */
export function findNamedSecrets(
    text: string,
    moreNames: ReadonlySet<string> = new Set(),
    lists: RedactionRangeType[] = [],
): RedactionRangeType[] {
    const expression = new RegExp(namedSecretShape);
    const readRunEnd = createRunReader(text);
    const ranges: RedactionRangeType[] = [];
    let match = expression.exec(text);
    while (match !== null) {
        const before = text.charAt(match.index - 1);
        const name = match[0].slice(countEscapeCharacters(before, match[0]));
        if (isSensitiveName(name, moreNames)) {
            const mark = match[1] ?? match[2]!;
            let from = expression.lastIndex + mark.length;
            let next: number | undefined;
            if (mark.includes(":")) {
                from = skip(text, from, yamlProperty);
                next = readYamlValue(text, match.index, from, ranges, lists);
            }
            if (next === undefined) {
                const isEscaped = text.charAt(match.index - 2) === "\\";
                const value = readValue(
                    text,
                    from,
                    normalizeName(name),
                    mark,
                    isEscaped ? `\\${before}` : before,
                    readRunEnd,
                );
                if (value?.form === "list") {
                    next = readList(text, value.start, ranges);
                    lists.push({ start: value.start, end: next });
                    // Brackets right before the next name are part of it, as
                    // `[` and `]` are in a name such as `user[password]`.
                    while (/[[\]]/.test(text.charAt(next - 1))) next -= 1;
                } else if (value !== undefined) {
                    next = hideValue(text, value, mark, moreNames, ranges);
                }
            }

            // What was read is not read again, which keeps the search linear.
            expression.lastIndex = Math.max(expression.lastIndex, next ?? 0);
        }

        match = expression.exec(text);
    }

    return ranges;
}

/**
 * Reads the end of the run without spaces, `;`, `&` or `,` that holds `start`.
 * The last run is kept, so one with many names in it is read once.
 */
function createRunReader(text: string): (start: number) => number {
    let from = 0;
    let to = -1;

    return (start) => {
        if (start < from || start > to) {
            from = start;
            to = skip(text, start, unquoted);
        }

        return to;
    };
}

/** Where the match of a sticky expression at `from` ends, or `from`. */
function skip(text: string, from: number, expression: RegExp): number {
    return matchesAt(text, from, expression) ? expression.lastIndex : from;
}

/**
 * Reads the value of a YAML name that stands on the lines after it: a list, a
 * single value or a block. Its secrets are added to `ranges`, and what a
 * stream has to hold is added to `lists`. Gives where the next name is looked
 * for, or `undefined` when there is no such value.
 */
function readYamlValue(
    text: string,
    nameAt: number,
    from: number,
    ranges: RedactionRangeType[],
    lists: RedactionRangeType[],
): number | undefined {
    if (
        text.length - from <= longestValue &&
        matchesAt(text, from, openValueLine)
    ) {
        lists.push({ start: nameAt, end: text.length });
    }

    const dashList = readDashList(text, nameAt, from, ranges);
    if (dashList !== undefined) {
        lists.push(dashList);

        // The names in it are still read, as of an item `user: x`.
        return from;
    }

    const below = readNextLine(text, nameAt, from);
    if (below !== undefined) {
        addSecret(ranges, text, below.start, below.end);

        return below.end;
    }

    const block = readBlock(text, nameAt, from);
    if (block === undefined) return undefined;
    addSecret(ranges, text, block.start, block.end);
    // A block with no line after it yet may still go on.
    lists.push({ start: block.start, end: block.heldUntil });

    return block.end;
}

/**
 * Where the value that starts after the mark sits, or the list. `before` is the
 * character before the name, with a `\\` that escapes it, so that a header can
 * be read to the end of its line. A value without quotes ends where its run
 * does: see `trimUnquoted`.
 */
function readValue(
    text: string,
    afterMark: number,
    name: string,
    mark: string,
    before: string,
    readRunEnd: (start: number) => number,
): ValueType | undefined {
    let from = afterMark;
    let header = mark.includes(":") ? before.slice(-1) : undefined;
    if (header !== undefined && matchesAt(text, from, typeAnnotation)) {
        // The type stays, and the value after it is read.
        from = typeAnnotation.lastIndex;
        header = undefined;
    } else if (mark.includes("?:")) {
        // `password?: x` declares a type, unless a value follows the type.
        return undefined;
    }
    if (matchesAt(text, from, containerStart)) return undefined;

    const isAuthorization = name.endsWith("authorization");
    const isWholeLine = isAuthorization || /cookies?$/.test(name);
    const isHeaderLine = header !== undefined && isWholeLine;
    if (
        matchesAt(text, from, listStart) ||
        (!isHeaderLine && matchesAt(text, from, plainListStart))
    ) {
        return { start: from, end: from, form: "list" };
    }

    const open = skip(text, from, quotePrefix);
    let start = open;
    let body: RegExp | undefined = quotedBodies[text.charAt(open)];
    if (text.startsWith('\\"', open)) {
        start += 2;
        body = escapedQuoted;
    } else if (body !== undefined) {
        const isTriple = matchesAt(text, open, tripleQuote);
        start += isTriple ? 3 : 1;
        if (isTriple && body === singleQuoted) body = tripleSingleQuoted;
    } else if (isHeaderLine) {
        body = before === '\\"' ? escapedQuoted : readLineExpression(header!);
    } else if (
        /(?:mnemonic|seedphrase)\d*$/.test(name) &&
        matchesAt(text, open, recoveryWords)
    ) {
        body = recoveryWords;
    }

    // Such a name may also stand before a scheme, as in `X-Api-Key: ApiKey x`.
    // In quotes, the words may be a passphrase, so all of it is hidden.
    const takesScheme =
        isAuthorization ||
        (body === undefined && /(?:auth|token|apikey)$/.test(name));
    const hasScheme =
        takesScheme && matchesAt(text, start, authorizationScheme);
    // The scheme stays; only the credentials are hidden.
    if (hasScheme) start = authorizationScheme.lastIndex;

    let end: number;
    if (body === undefined) {
        end = readRunEnd(start);
    } else if (hasScheme && !matchesAt(text, start, parameterStart)) {
        // The credentials end the value, so no more of the line is read.
        const credentialsEnd = trimUnquoted(text, start, readRunEnd(start));
        end = skip(text.slice(0, credentialsEnd), start, body);
    } else {
        // No more is read than can be hidden: a quoted body with millions of
        // escapes would overflow the stack. The 3 let a doubled quote at the
        // limit be seen whole.
        end = skip(text.slice(0, start + longestValue + 3), start, body);
        if (isHeaderLine) end = trimEnd(text, start, end);
    }

    end = Math.max(start, Math.min(end, start + longestValue));

    if (body === undefined) return { start, end, form: "bare" };

    return { start, end, form: body === recoveryWords ? "words" : "whole" };
}

/**
 * Reads a list from its `[`: the quoted and plain items, also of lists inside
 * it, up to its `]` or the first thing that is neither, such as an object. The
 * names from there on are read as usual. Gives where it stopped.
 */
function readList(
    text: string,
    open: number,
    ranges: RedactionRangeType[],
): number {
    const window = text.slice(0, open + longestValue);
    let depth = 0;
    let index = open;
    while (index < window.length) {
        const character = window[index]!;
        if (character === "[") {
            depth += 1;
            index += 1;
        } else if (character === "]") {
            depth -= 1;
            index += 1;
            if (depth === 0) break;
        } else if (character === "," || /\s/.test(character)) {
            index += 1;
        } else {
            const item = readItem(window, index);
            if (!matchesAt(window, item.after, itemEnd)) break;
            addSecret(ranges, window, item.start, item.end);
            index = item.after;
        }
    }

    return index;
}

/**
 * Adds a value that is no list to `ranges`. Gives where the next name is looked
 * for: after the value, or at a name that the value holds.
 */
function hideValue(
    text: string,
    { start, end: valueEnd, form }: ValueType,
    mark: string,
    moreNames: ReadonlySet<string>,
    ranges: RedactionRangeType[],
): number {
    let end = valueEnd;
    if (form === "words") {
        // A name after the words, as in `password=x`, reads as one more word.
        const label = findLabel(text, { start, end }, moreNames);
        if (label !== undefined) end = trimEnd(text, start, label);
    } else if (form === "bare") {
        const label = findLabel(text, { start, end }, moreNames);
        // In `password=secret: refused` the word is the value, and the colon
        // belongs to the sentence.
        const isAssignedWord =
            mark === "=" &&
            label === start &&
            text.indexOf(":", start) === end - 1;
        if (label !== undefined && !isAssignedWord) return label;
        end = isAssignedWord ? end - 1 : trimUnquoted(text, start, end);
    }

    addSecret(ranges, text, start, end);

    return end;
}

/**
 * Reads the YAML list under a name that starts its line: the `- ` lines below
 * it, indented as much as the name or more. The plain and quoted items are
 * added to `ranges`. An item that is an object is left to its own names, and
 * the lines under an item are passed over. Gives where the list stands.
 */
function readDashList(
    text: string,
    nameAt: number,
    from: number,
    ranges: RedactionRangeType[],
): RedactionRangeType | undefined {
    if (
        !matchesAt(text, from, dashListHeader) ||
        !isFirstOnLine(text, nameAt)
    ) {
        return undefined;
    }

    const column = readColumn(text, nameAt);
    const window = text.slice(0, from + longestValue);
    let next = dashListHeader.lastIndex;
    let dashColumn: number | undefined;
    let end: number | undefined;
    while (end === undefined && next < window.length) {
        indentedLine.lastIndex = next;
        const line = indentedLine.exec(window)!;
        const [, indent, rest] = line as unknown as [string, string, string];
        const content = rest.trimEnd();
        next = indentedLine.lastIndex;
        if (content === "" || content.startsWith("#")) continue;
        if (dashColumn !== undefined && indent.length > dashColumn) continue;
        if (
            indent.length < (dashColumn ?? column) ||
            !matchesAt(content, 0, itemDashes)
        ) {
            end = line.index;
        } else {
            dashColumn = indent.length;
            const dashAt = line.index + indent.length;
            const itemAt = skip(
                window,
                dashAt + itemDashes.lastIndex,
                yamlProperty,
            );
            const block = readBlock(window, dashAt, itemAt);
            if (block === undefined) {
                const lineEnd = window.slice(0, dashAt + content.length);
                readDashItem(lineEnd, itemAt, ranges);
            } else {
                addSecret(ranges, window, block.start, block.end);
            }
        }
    }

    // The list may go on when the text ends before a line that closes it.
    const isOpen = end === undefined && window.length === text.length;
    if (dashColumn === undefined && !isOpen) return undefined;

    return { start: from, end: isOpen ? text.length : (end ?? window.length) };
}

/**
 * Where a YAML value sits that is written on the line after its name, indented
 * more than the name, which starts its own line.
 */
function readNextLine(
    text: string,
    nameAt: number,
    from: number,
): RedactionRangeType | undefined {
    nextLineValue.lastIndex = from;
    const line = nextLineValue.exec(text);
    if (line === null) return undefined;

    const [, indent, value] = line as unknown as [string, string, string];
    if (
        !isFirstOnLine(text, nameAt) ||
        indent.length <= readColumn(text, nameAt)
    ) {
        return undefined;
    }

    const quote = /^["']/.test(value) ? 1 : 0;
    const start =
        nextLineValue.lastIndex - (line[0].length - line[0].indexOf(value));
    const end = start + Math.min(value.length - quote, longestValue);

    return { start: start + quote, end };
}

/**
 * Adds what of a value is to be hidden to `ranges`: all of it, or of a variable
 * with a written default the default only. Nothing of a stand-in.
 */
function addSecret(
    ranges: RedactionRangeType[],
    text: string,
    start: number,
    end: number,
): void {
    let from = start;
    let to = end;
    let variable = defaultStart.exec(text.slice(from, to));
    while (variable !== null) {
        from += variable[0].length;
        if (text[to - 1] === "}") to -= 1;
        variable = defaultStart.exec(text.slice(from, to));
    }

    if (isSecretValue(text.slice(from, to))) {
        ranges.push({ start: from, end: to });
    }
}

/**
 * Where the text of a YAML block value sits: the lines after `|` or `>` that
 * are indented more than the name at `nameAt`.
 */
function readBlock(
    text: string,
    nameAt: number,
    from: number,
): (RedactionRangeType & { heldUntil: number }) | undefined {
    if (!matchesAt(text, from, blockHeader)) return undefined;

    const column = readColumn(text, nameAt);
    const window = text.slice(0, blockHeader.lastIndex + longestValue);
    indentedLine.lastIndex = blockHeader.lastIndex;
    let start: number | undefined;
    let end = 0;
    let line = indentedLine.exec(window);
    while (line !== null && line[0] !== "") {
        const [, indent, rest] = line as unknown as [string, string, string];
        const content = rest.trimEnd();
        if (content !== "") {
            if (indent.length <= column) break;
            start ??= line.index + indent.length;
            end = line.index + indent.length + content.length;
        }

        line = indentedLine.exec(window);
    }

    if (start === undefined) return undefined;
    // Past the most that is hidden, no more is waited for.
    const isOpen =
        window.length === text.length && (line === null || line[0] === "");

    return { start, end, heldUntil: isOpen ? text.length : end };
}

/** Whether only an indent, a `- ` or a quote stands before the name. */
function isFirstOnLine(text: string, nameAt: number): boolean {
    const lineStart = text.lastIndexOf("\n", nameAt) + 1;

    return /^[ \t]*(?:- )?["']?$/.test(text.slice(lineStart, nameAt));
}

/** The column of the name at `nameAt`, or of the quote that opens it. */
function readColumn(text: string, nameAt: number): number {
    const column = nameAt - text.lastIndexOf("\n", nameAt) - 1;

    return /["']/.test(text.charAt(nameAt - 1)) ? column - 1 : column;
}

/**
 * Adds the value of one list item to `ranges`. `text` ends where the line of
 * the item does.
 */
function readDashItem(
    text: string,
    from: number,
    ranges: RedactionRangeType[],
): void {
    const first = text.charAt(from);
    if (first === "{") return;

    if (
        matchesAt(text, from, listStart) ||
        matchesAt(text, from, plainListStart)
    ) {
        readList(text, from, ranges);

        return;
    }

    let start = from;
    let end: number;
    if (quotedBodies[first] !== undefined) {
        const item = readItem(text, from);
        if (!matchesAt(text, item.after, afterItem)) return;
        ({ start, end } = item);
    } else {
        const value = text
            .slice(from)
            .split(/[ \t]#/, 1)[0]!
            .trimEnd();
        // `name: value` is an object, whose names are read on their own.
        if (/:(?:[ \t]|$)/.test(value)) return;
        end = from + value.length;
    }

    addSecret(ranges, text, start, end);
}

/**
 * Where a secret name stands in a value without quotes whose own value is not
 * in it: it comes after, as in `{password: "x"}`, or is in quotes.
 */
function findLabel(
    text: string,
    value: RedactionRangeType,
    moreNames: ReadonlySet<string>,
): number | undefined {
    const expression = new RegExp(namedSecretShape);
    expression.lastIndex = value.start;
    let match = expression.exec(text);
    while (match !== null && match.index < value.end) {
        const mark = match[1] ?? match[2]!;
        const after = match.index + match[0].length + mark.length;
        const open = skip(text, after, quotePrefix);
        const isOutside =
            after > value.end ||
            /^(?:\\?["'`])/.test(text.slice(open, open + 2));
        if (isOutside && isSensitiveName(match[0], moreNames)) {
            return match.index;
        }

        match = expression.exec(text);
    }

    return undefined;
}

/** One item of a list: its value and where the text goes on after it. */
function readItem(
    text: string,
    from: number,
): RedactionRangeType & { after: number } {
    const open = skip(text, from, quotePrefix);
    const isEscaped = text.startsWith('\\"', open);
    const quote = isEscaped ? '\\"' : text[open]!;
    const body = isEscaped ? escapedQuoted : quotedBodies[quote];
    if (body === undefined) {
        const end = skip(text, from, plainItem);

        return { start: from, end, after: end };
    }

    const start = open + quote.length;
    const end = skip(text, start, body);
    const after = text.startsWith(quote, end) ? end + quote.length : end;

    return { start, end, after };
}

/**
 * Whether a sticky expression matches at `index`. Its `lastIndex` is then
 * where the match ends.
 */
function matchesAt(text: string, index: number, expression: RegExp): boolean {
    expression.lastIndex = index;

    return expression.test(text);
}

/** What a header value holds: the line, up to a quote that opened it. */
function readLineExpression(before: string): RegExp {
    if (before === '"') return restBeforeDoubleQuote;
    if (before === "'") return restBeforeSingleQuote;
    if (before === "`") return backtickQuoted;

    return restOfLine;
}

/**
 * The end of a value without quotes, before a quote or a bracket that closes
 * what was opened before the value.
 */
function trimUnquoted(text: string, start: number, runEnd: number): number {
    let end = runEnd;
    const value = text.slice(start, end);
    const extra: Record<string, number> = {
        "}": countOf(value, "}") - countOf(value, "{"),
        "]": countOf(value, "]") - countOf(value, "["),
        ")": countOf(value, ")") - countOf(value, "("),
    };
    while (end > start) {
        const last = text[end - 1]!;
        if (last === '"' || last === "'" || last === "`") {
            end -= text[end - 2] === "\\" ? 2 : 1;
        } else if ((extra[last] ?? 0) > 0) {
            extra[last]! -= 1;
            end -= 1;
        } else {
            break;
        }
    }

    return Math.max(start, end);
}

/** The end of a value without the white space before `valueEnd`. */
function trimEnd(text: string, start: number, valueEnd: number): number {
    let end = valueEnd;
    while (end > start && /\s/.test(text[end - 1]!)) end -= 1;

    return end;
}

/** How often one character stands in `text`. */
function countOf(text: string, character: string): number {
    return text.split(character).length - 1;
}

/** Whether a value is more than a switch, nothing or a stand-in. */
function isSecretValue(value: string): boolean {
    return value !== "" && !emptyWord.test(value) && !stand.test(value);
}
