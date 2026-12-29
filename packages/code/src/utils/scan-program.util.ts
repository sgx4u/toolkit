import { programRules } from "../data/program-rules.data.js";
import type {
    ProgramNameType,
    ProgramRulesType,
    StringRuleType,
} from "../data/program-rules.data.js";
import type { CodeTokenKindType } from "../tokenize-code/tokenize-code.type.js";
import {
    findLineEnd,
    indexOrEnd,
    matchAt,
    pushCharacter,
    pushFirstMatch,
    pushHereDocument,
    pushMatch,
    pushSpan,
    skipSpaces,
} from "./code-cursor.util.js";
import type { CodeCursorType } from "./code-cursor.util.js";

/** What the scanner is inside of: code, a string, or a part of JSX. */
type FrameType =
    | { kind: "code"; base: number; close?: string }
    | { kind: "string"; rule: StringRuleType; isField: boolean }
    | { kind: "tag"; closing: boolean; named: boolean }
    | { kind: "children" };

type WordKindType = "keyword" | "soft" | "constant" | "type";

/** The state of one scan. */
type ProgramType = {
    cursor: CodeCursorType;
    rules: ProgramRulesType;
    words: Map<string, WordKindType>;
    /**
     * What encloses the current place, from the outside in. A list and not
     * recursion, so code that nests deeply cannot exhaust the stack.
     */
    frames: FrameType[];
    /** The brackets that are open. Those of a code frame start at its `base`. */
    brackets: string[];
    /** Where the open `{` are in `brackets`. */
    braces: number[];
    /** The last character that is not white space or a comment. */
    previous: string;
    /** The word `previous` belongs to, or `""`. */
    previousWord: string;
    /** Whether a value ends here, so that `/` divides and `<` compares. */
    afterValue: boolean;
    /** Whether only white space comes before on this line. */
    atLineStart: boolean;
    /** Up to here no `/` starts a regular expression. */
    noRegexBefore: number;
    /** The text that ends the program, such as the `?>` of PHP. */
    stop: string | undefined;
};

const wordPattern = /[\p{L}_$][\p{L}\p{N}\p{M}_$]*/uy;
/** The `5` of `..5` is a number, because the dots end a range. */
const numberPattern =
    /(?:0[xXbBoO][\da-fA-F_']+|(?:\d(?:[\d_]|'(?=\d))*(?:\.(?![.\p{L}_]))?|(?<!\.)(?=\.\d))(?:(?<!\.)\.\d)?[\d_]*(?:[eE][+-]?\d+)?)[\p{L}\d_]*/uy;
const spacePattern = /\s+/y;
const variablePattern = /\$(?:\{[^}\n]*\}?|[\p{L}_]\w*|\d+)/uy;
const annotationPattern = /@[\p{L}_][\w.]*/uy;
const directivePattern = /#[ \t]*[a-zA-Z]+/y;
const includePattern = /<[^<>\n]*>/y;
const lifetimePattern = /'[\p{L}_]\w*(?!')/uy;
const rustCharacterPattern = /'(?:\\[^\n][^'\n]{0,10}|[^'\\\n])'/uy;
/** A generic and not an element: `<T,>`, or `<T>(` with no `</T>` near. */
const genericPattern =
    /<(?:const\s+)?[\w$]+\s*(?:[,=]|extends\b)|<([A-Z][\w$]*)>\s*\((?![^]{0,500}?<\/\1\s*>)/y;
const regexPattern =
    /^\/(?:\\[^\n]|\[(?:\\[^\n]|[^\]\\\n])*\]|[^[/\\\n])+\/[a-z]*/y;
const blockCommentPattern = /\/\*[^]*?(?:\*\/|$)/y;
const tagNamePattern = /[^\s=>/{}"'<]+/y;
const typeArgumentsPattern = /<[^<>\n]*>/y;
/**
 * The `\'` of a raw string that does not end it, as in the `'it\'s'` of MySQL.
 * It ends the string in `ESCAPE '\'` and in `'c:\' AS path`.
 */
const quoteEscapePattern =
    /\\'(?![ \t]*(?:[,);|=\r\n]|$|escape\b|[A-Z]{2,}\b))/y;
const childrenPattern = /[^<{]+/y;
const jsxStartPattern = /<[\p{L}_$>]/uy;
const nextWordPattern = /[\w$"'`{[*]/;
const macroPattern = /![([{ ]/y;
/** Number types with their size, such as `int64`, `u8` and `size_t`. */
const sizedTypePattern = /^(?:u?int|float|[iuf])(?:8|16|32|64|128)(?:_t)?$|_t$/;
const functionWordPattern = /^(?:function|def|fn|func?|sub)$/i;
const capitalPattern = /^\p{Lu}(?:$|.*\p{Ll})/u;
const upperPattern = /^\p{Lu}[\p{Lu}\d_]+$/u;
const typePositionPattern = /[:|&<,=?]/;
/** Words before the name of a type. */
const typeWordPattern =
    /^(?:class|enum|extends|implements|impl|interface|new|struct|trait|type)$/;
/** Words before a type of TypeScript, where a primitive one can stand. */
const typeOperatorPattern = /^(?:as|extends|is|keyof|satisfies)$/;

/** What the scanner needs to know about a language. */
type LanguageType = {
    rules: ProgramRulesType;
    words: Map<string, WordKindType>;
};

/** The languages that were used, kept for the next call. */
const languages = new Map<ProgramNameType, LanguageType>();

/**
 * Scans a program: comments, strings, numbers and words by the rules of its
 * language. Stops before `stop`, or at the end of the code.
 */
export function scanProgram(
    cursor: CodeCursorType,
    name: ProgramNameType,
    stop?: string,
): void {
    const program: ProgramType = {
        cursor,
        ...getLanguage(name),
        frames: [{ kind: "code", base: 0 }],
        brackets: [],
        braces: [],
        previous: "",
        previousWord: "",
        afterValue: false,
        atLineStart: true,
        noRegexBefore: 0,
        stop,
    };
    while (cursor.index < cursor.code.length) {
        const frame = program.frames.at(-1)!;
        if (frame.kind === "code") {
            if (
                stop !== undefined &&
                cursor.code.startsWith(stop, cursor.index)
            ) {
                return;
            }

            scanCodePart(program, frame);
        } else if (frame.kind === "string") scanString(program, frame);
        else if (frame.kind === "tag") scanTag(program, frame);
        else scanChildren(program);
    }
}

/** The rules of a language and the kind of each word they list. */
function getLanguage(name: ProgramNameType): LanguageType {
    const known = languages.get(name);
    if (known) return known;

    const rules = programRules[name]();
    const words = new Map<string, WordKindType>();
    const lists: [string | undefined, WordKindType][] = [
        [rules.types, "type"],
        [rules.constants, "constant"],
        [rules.softKeywords, "soft"],
        [rules.keywords.join(" "), "keyword"],
    ];
    for (const [list, kind] of lists) {
        for (const word of list?.split(" ") ?? []) words.set(word, kind);
    }

    const language = { rules, words };
    languages.set(name, language);

    return language;
}

/** Scans one piece of ordinary code. */
function scanCodePart(
    program: ProgramType,
    frame: Extract<FrameType, { kind: "code" }>,
): void {
    const { cursor, rules } = program;
    const { code, index } = cursor;
    const character = code.charAt(index);
    if (rules.ownPatterns && pushFirstMatch(cursor, rules.ownPatterns)) {
        const { type } = cursor.spans.at(-1)!;
        if (type !== "comment") {
            const isWord = type === "keyword" || type === "operator";
            setPrevious(program, "a", !isWord || character === "'");
        }

        program.atLineStart = false;

        return;
    }

    // The most common pieces first: a word, then white space.
    const word =
        // Only JavaScript starts a name with a `$`.
        character === "$" && !rules.jsx && !rules.typesNeedPosition
            ? undefined
            : matchAt(code, index, wordPattern);
    if (word !== undefined) {
        program.atLineStart = false;
        scanWord(program, word);

        return;
    }
    if (pushMatch(cursor, "plain", spacePattern)) {
        program.atLineStart ||= code.slice(index, cursor.index).includes("\n");

        return;
    }

    const isLineStart = program.atLineStart;
    if (scanComment(program)) return;
    program.atLineStart = false;
    if (pushMatch(cursor, "number", numberPattern)) {
        setPrevious(program, "0", true);

        return;
    }
    // Most punctuation starts none of these, so it skips the search.
    if (
        "\"'`#$@<[".includes(character) &&
        ((character === "#" && scanHash(program, isLineStart)) ||
            scanStringStart(program) ||
            scanSigil(program, character, isLineStart))
    ) {
        return;
    }
    if (character === "<" && rules.jsx && isJsxStart(program)) {
        pushSpan(cursor, "plain", index + 1);
        program.frames.push({ kind: "tag", closing: false, named: false });

        return;
    }
    if (character === "/" && rules.regex && scanRegex(program)) return;
    if (scanBracket(program, frame, character)) return;
    pushCharacter(
        cursor,
        "+-*/%=<>!&|^~?".includes(character) ? "operator" : "plain",
    );
    setPrevious(
        program,
        character,
        // A `!` after a value of TypeScript says that it is not null.
        ")]}".includes(character) || (character === "!" && program.afterValue),
    );
}

/** Records the last thing that was read. */
function setPrevious(
    program: ProgramType,
    character: string,
    afterValue: boolean,
    word = "",
): void {
    program.previous = character;
    program.previousWord = word;
    program.afterValue = afterValue;
}

/** Scans a word: a keyword, a type, a function or a plain name. */
function scanWord(program: ProgramType, word: string): void {
    const { cursor, rules } = program;
    const { code, index } = cursor;
    const end = index + word.length;
    if (scanPrefixedString(program, word)) return;

    const type = getWordType(program, word, end);
    const isMacro =
        rules.rust && matchAt(code, end, macroPattern) !== undefined;
    pushSpan(cursor, isMacro ? "function" : type, isMacro ? end + 1 : end);
    setPrevious(
        program,
        "a",
        type !== "keyword" || word === "this" || word === "super",
        word,
    );
}

/** Scans a comment. Says whether there was one. */
function scanComment({ cursor, frames, rules, stop }: ProgramType): boolean {
    const { code, index } = cursor;
    if (rules.blockComments && code.startsWith("/*", index)) {
        if (!rules.nestedComments) {
            return pushMatch(cursor, "comment", blockCommentPattern);
        }

        pushSpan(cursor, "comment", findNestedEnd(code, index, /\/\*|\*\//g));

        return true;
    }
    if (!rules.lineComments.some((mark) => code.startsWith(mark, index))) {
        return false;
    }
    // The `#` of `f"{n:#x}"` is part of a format.
    if (code[index] === "#" && frames.length > 1) return false;
    if (rules.hashAttributes && code.startsWith("#[", index)) return false;

    let end = findLineEnd(code, index);
    if (stop !== undefined) {
        // A PHP line comment ends at the closing tag too.
        const tag = code.slice(index, end).indexOf(stop);
        if (tag >= 0) end = index + tag;
    }

    pushSpan(cursor, "comment", end);

    return true;
}

/** Scans what a `#` starts: an attribute or a directive. */
function scanHash(program: ProgramType, isLineStart: boolean): boolean {
    const { cursor, rules } = program;
    const { code, index } = cursor;
    if (rules.hashAttributes && /^#!?\[/.test(code.slice(index, index + 3))) {
        pushSpan(cursor, "annotation", findNestedEnd(code, index, /[[\]]/g));
        setPrevious(program, "]", false);

        return true;
    }
    if (rules.directives && isLineStart) {
        const directive = matchAt(code, index, directivePattern);
        if (directive === undefined) return false;
        pushSpan(cursor, "annotation", index + directive.length);
        if (directive.endsWith("include")) {
            pushSpan(cursor, "plain", skipSpaces(code, cursor.index));
            pushMatch(cursor, "string", includePattern);
        }

        return true;
    }

    return false;
}

/** Enters a string. Says whether one starts here. */
function scanStringStart(program: ProgramType): boolean {
    const { cursor, rules } = program;
    const mark = rules.hereDocuments
        ? matchAt(cursor.code, cursor.index, rules.hereDocuments)
        : undefined;
    if (mark !== undefined) {
        pushSpan(cursor, "operator", cursor.index + mark.length);
        // The rest of the line is code, such as the `)` of a call.
        pushSpan(cursor, "plain", findLineEnd(cursor.code, cursor.index));
        pushHereDocument(cursor, mark.replace(/\W+/g, ""), "(?!\\w)");
        setPrevious(program, '"', true);

        return true;
    }

    const rule = rules.strings.find(({ open }) =>
        cursor.code.startsWith(open, cursor.index),
    );
    if (rule === undefined) return false;
    pushSpan(cursor, "string", cursor.index + rule.open.length);
    program.frames.push({
        kind: "string",
        rule,
        isField: isFieldPosition(program),
    });

    return true;
}

/** Scans what `$`, `@` and `'` start in the languages that use them. */
function scanSigil(
    program: ProgramType,
    character: string,
    isLineStart: boolean,
): boolean {
    const { cursor, rules, afterValue } = program;
    const isFound =
        (character === "$" &&
            !!rules.variables &&
            pushMatch(cursor, "variable", variablePattern)) ||
        (character === "@" &&
            !!rules.annotations &&
            // After a value it joins two, unless a line starts here.
            (isLineStart || !afterValue) &&
            pushMatch(cursor, "annotation", annotationPattern)) ||
        (character === "'" &&
            !!rules.rust &&
            (pushMatch(cursor, "string", rustCharacterPattern) ||
                pushMatch(cursor, "type", lifetimePattern)));
    if (isFound) setPrevious(program, character, character !== "@");

    return isFound;
}

/** Whether the `<` here opens a JSX element and not a comparison or a generic. */
function isJsxStart({ cursor, afterValue }: ProgramType): boolean {
    const { code, index } = cursor;

    return (
        !afterValue &&
        matchAt(code, index, jsxStartPattern) !== undefined &&
        matchAt(code, index, genericPattern) === undefined
    );
}

/** Scans a regular expression. Says whether the `/` here starts one. */
function scanRegex(program: ProgramType): boolean {
    const { cursor } = program;
    const { code, index } = cursor;
    if (program.afterValue || index < program.noRegexBefore) return false;

    const lineEnd = findLineEnd(code, index);
    const text = matchAt(code.slice(index, lineEnd), 0, regexPattern);
    if (text !== undefined) {
        pushSpan(cursor, "regex", index + text.length);
        setPrevious(program, "/", true);

        return true;
    }

    // One failed search is enough for the line, so a line of `/` stays quick.
    program.noRegexBefore = lineEnd;

    return false;
}

/**
 * Counts a bracket. Says whether it is the `}` that ends the code inside a
 * string or JSX, which it then passes.
 */
function scanBracket(
    { cursor, frames, brackets, braces }: ProgramType,
    { base, close }: Extract<FrameType, { kind: "code" }>,
    character: string,
): boolean {
    if ("([{".includes(character)) {
        if (character === "{") braces.push(brackets.length);
        brackets.push(character);
    } else if (character === "}") {
        const open = braces.at(-1) ?? -1;
        // Drops what was left open inside the braces too.
        brackets.length = Math.max(open, base);
        if (open >= base) braces.pop();
        else if (close === "}") return leaveCode(cursor, frames);
    } else if (")]".includes(character)) {
        if (brackets.length > base) {
            if (brackets.at(-1) !== "{") brackets.pop();
        } else if (close === character) return leaveCode(cursor, frames);
    }

    return false;
}

/** Passes the bracket that ends the code inside a string or JSX. */
function leaveCode(cursor: CodeCursorType, frames: FrameType[]): true {
    pushSpan(cursor, "plain", cursor.index + 1);
    frames.pop();

    return true;
}

/**
 * The end of the comment or the `[` that opens at or after `start` and may hold
 * others. `marks` finds what opens and closes one.
 */
function findNestedEnd(code: string, start: number, marks: RegExp): number {
    marks.lastIndex = start;
    let depth = 0;
    for (let mark = marks.exec(code); mark; mark = marks.exec(code)) {
        depth += mark[0] === "/*" || mark[0] === "[" ? 1 : -1;
        if (depth === 0) return marks.lastIndex;
    }

    return code.length;
}

/** Whether the name of a field may stand here. */
function isFieldPosition({ brackets, previous, rules }: ProgramType): boolean {
    return (
        !!rules.fields &&
        brackets.at(-1) === "{" &&
        !!previous &&
        "{,;".includes(previous)
    );
}

/** Reads a string up to its end or to code inside it. */
function scanString(
    program: ProgramType,
    { rule, isField }: Extract<FrameType, { kind: "string" }>,
): void {
    const { cursor, frames } = program;
    const { code } = cursor;
    const close = rule.close ?? rule.open;
    let index = cursor.index;
    for (; index < code.length; index += 1) {
        const character = code.charAt(index);
        const mark = rule.interpolation?.find((open) =>
            code.startsWith(open, index),
        );
        if (mark === "$") {
            const variable = matchAt(code, index, variablePattern);
            if (variable !== undefined) {
                pushSpan(cursor, "string", index);
                pushSpan(cursor, "variable", index + variable.length);

                return;
            }
        } else if (mark === "{" && code[index + 1] === "{") index += 1;
        else if (mark) {
            pushSpan(cursor, "string", index);
            enterCode(program, index + mark.length);

            return;
        } else if (
            character === (rule.escape ?? "\\") &&
            (!rule.raw || matchAt(code, index, quoteEscapePattern))
        ) {
            index += code.startsWith("\r\n", index + 1) ? 2 : 1;
        } else if (code.startsWith(close, index)) {
            if (!rule.doubled || !code.startsWith(close, index + 1)) {
                pushSpan(cursor, "string", index + close.length);
                break;
            }

            index += 1;
        } else if (
            !rule.multiline &&
            (character === "\n" || character === "\r")
        ) {
            pushSpan(cursor, "string", index);
            break;
        }
    }

    pushSpan(cursor, "string", index);
    if (isField && isFollowedByColon(code, cursor.index)) {
        cursor.spans.at(-1)!.type = "property";
    }

    frames.pop();
    setPrevious(program, '"', true);
}

/** Passes the mark up to `end` that opens code inside a string or JSX. */
function enterCode(program: ProgramType, end: number): void {
    pushSpan(program.cursor, "plain", end);
    program.frames.push({
        kind: "code",
        base: program.brackets.length,
        close: program.cursor.code[end - 1] === "(" ? ")" : "}",
    });
    setPrevious(program, "{", false);
}

/** Whether `:`, or `?:` of an optional field, is next on the line. */
function isFollowedByColon(code: string, index: number): boolean {
    const next = skipSpaces(code, index);
    const colon = code.charAt(next) === "?" ? next + 1 : next;

    return code.charAt(colon) === ":" && code.charAt(colon + 1) !== ":";
}

/** Scans a string with letters before its quote, such as `f"{x}"`. */
function scanPrefixedString(program: ProgramType, word: string): boolean {
    const { cursor, rules } = program;
    const { code, index } = cursor;
    const start = index + word.length;
    if (!rules.stringPrefixes || !/["'#]/.test(code.charAt(start)))
        return false;

    const prefix = word.toLowerCase();
    if (!rules.stringPrefixes.split(" ").includes(prefix)) return false;

    const isRaw = prefix.includes("r");
    if (isRaw && (rules.rust || rules.directives)) {
        const close = getRawClose(code, start, rules.rust === true);
        if (close === undefined) return false;
        pushSpan(
            cursor,
            "string",
            indexOrEnd(code, close.text, close.from) + close.text.length,
        );
        setPrevious(program, '"', true);

        return true;
    }

    const quote = rules.strings.find(({ open }) =>
        code.startsWith(open, start),
    );
    if (quote === undefined) {
        // A byte such as `b'a'` in Rust.
        const byte = matchAt(code, start, rustCharacterPattern);
        if (!rules.rust || byte === undefined) return false;
        pushSpan(cursor, "string", start + byte.length);
        setPrevious(program, '"', true);

        return true;
    }

    pushSpan(cursor, "string", start + quote.open.length);
    // A `\` before the quote keeps a raw Python string open too.
    program.frames.push({
        kind: "string",
        rule: /[ft]/.test(prefix) ? { ...quote, interpolation: ["{"] } : quote,
        isField: false,
    });

    return true;
}

/** What ends the raw string that opens at `start`, and where to look for it. */
function getRawClose(
    code: string,
    start: number,
    isRust: boolean,
): { text: string; from: number } | undefined {
    const open = matchAt(
        code,
        start,
        isRust ? /#{0,255}"/y : /"[^()\\\s"]{0,16}\(/y,
    );
    if (open === undefined) return undefined;

    return {
        text: isRust ? `"${open.slice(0, -1)}` : `)${open.slice(1, -1)}"`,
        from: start + open.length,
    };
}

/** The type of a word, from the word itself and what stands around it. */
function getWordType(
    program: ProgramType,
    word: string,
    end: number,
): CodeTokenKindType {
    const { rules, previous, previousWord } = program;
    const { code } = program.cursor;
    const next = skipSpaces(code, end);
    const isCall =
        code.charAt(next) === "(" && (!rules.ignoreCase || next === end);
    if (
        isFieldPosition(program) &&
        isFollowedByColon(code, end) &&
        !(word === "default" && previous === ";")
    ) {
        return "property";
    }

    const isMember = isAfterMemberMark(program);
    if (!isMember) {
        const listed = program.words.get(
            rules.ignoreCase ? word.toLowerCase() : word,
        );
        if (listed === "soft") {
            if (next > end && nextWordPattern.test(code.charAt(next))) {
                return "keyword";
            }
        } else if (
            listed !== undefined &&
            (listed !== "type" ||
                !rules.typesNeedPosition ||
                typeOperatorPattern.test(previousWord) ||
                (typePositionPattern.test(previous) && code[end] !== "."))
        ) {
            return listed;
        }
        if (typeWordPattern.test(previousWord)) return "type";
    }
    if (isCall) return "function";
    if (functionWordPattern.test(previousWord)) return "function";
    if (rules.plainNames) return "plain";
    if (
        capitalPattern.test(word) ||
        (rules.sizedTypes && sizedTypePattern.test(word))
    ) {
        return "type";
    }
    if (isMember) return "property";

    return upperPattern.test(word) ? "constant" : "plain";
}

/** Whether the word names a member: it follows `.` or `->`. */
function isAfterMemberMark({ cursor, previous }: ProgramType): boolean {
    const { code, index } = cursor;
    if (previous === ".") {
        // `...args` spreads a value, and `..end` closes a range.
        return code.charAt(index - 2) !== ".";
    }

    return previous === ">" && code.startsWith("->", index - 2);
}

/** Scans a piece of a JSX tag, after its `<` or `</`. */
function scanTag(
    program: ProgramType,
    frame: Extract<FrameType, { kind: "tag" }>,
): void {
    const { cursor, frames } = program;
    const { code, index } = cursor;
    if (scanComment(program)) return;
    const character = code.charAt(index);
    if (character === ">" || code.startsWith("/>", index)) {
        pushSpan(cursor, "plain", index + (character === ">" ? 1 : 2));
        frames.pop();
        if (character === ">" && !frame.closing) {
            frames.push({ kind: "children" });
        } else setPrevious(program, ">", true);

        return;
    }
    if (character === "{") {
        enterCode(program, index + 1);

        return;
    }
    if (character === '"' || character === "'") {
        pushSpan(cursor, "string", indexOrEnd(code, character, index + 1) + 1);

        return;
    }
    if (pushMatch(cursor, "plain", spacePattern)) return;
    if (pushMatch(cursor, frame.named ? "attribute" : "tag", tagNamePattern)) {
        if (!frame.named) pushMatch(cursor, "type", typeArgumentsPattern);
        frame.named = true;
    } else pushCharacter(cursor);
}

/** Scans the text between JSX tags up to the next tag or `{`. */
function scanChildren(program: ProgramType): void {
    const { cursor, frames } = program;
    const { code, index } = cursor;
    if (pushMatch(cursor, "plain", childrenPattern)) return;
    if (code.charAt(index) === "{") {
        enterCode(program, index + 1);

        return;
    }

    const closing = code.startsWith("</", index);
    if (closing) frames.pop();
    pushSpan(cursor, "plain", index + (closing ? 2 : 1));
    frames.push({ kind: "tag", closing, named: false });
}
