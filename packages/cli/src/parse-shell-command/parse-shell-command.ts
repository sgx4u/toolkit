import { readAnsiQuoted } from "../utils/read-ansi-quoted.util.js";
import type {
    ShellCommandType,
    ShellRedirectionType,
} from "./parse-shell-command.type.js";

const reservedWords = new Set([
    "!",
    "[[",
    "]]",
    "{",
    "}",
    "case",
    "coproc",
    "do",
    "done",
    "elif",
    "else",
    "esac",
    "fi",
    "for",
    "function",
    "if",
    "in",
    "select",
    "then",
    "time",
    "until",
    "while",
]);

const assignmentExpression = /^[A-Za-z_]\w*=/;
/** An array element or `+=`, which `sh` and `bash` read differently. */
const unreadAssignmentExpression = /^[A-Za-z_]\w*(?:\[|\+=)/;
const namedDescriptorExpression = /^\{.*\}$/s;
const bracedParameterExpression = /\{(?:#?[A-Za-z_]\w*|\d+|[@*#?$!-])\}/y;
const parameterStartExpression = /^[A-Za-z0-9_@*#?$!-]$/;
const specialParameterExpression = /^[@*#?$!-]$/;

/** One word of a line, and what a shell would make of it. */
type WordType = {
    value: string;
    next: number;
    /** How many characters at the start were written without quoting. */
    plainLength: number;
    isQuoted: boolean;
    hasAnsiQuote: boolean;
    hasExpansion: boolean;
};

/** A piece of a word read from a quote or a `$`. */
type PieceType = { value: string; next: number; hasExpansion: boolean };

/**
 * Reads a `sh` or `bash` command line into its simple commands, without
 * running or expanding anything, so you can check what it would run.
 *
 * The commands are in the order written, each with its assignments, its
 * arguments, its redirections and the operator after it: `&&`, `||`, `|`,
 * `;` or `&`. A line break separates commands as `;` does. Comments are
 * dropped, lines ending in a backslash are joined, and quotes are read as a
 * shell reads them, with `$'...'` read as bash does. Empty, blank or
 * comment-only text gives `[]`.
 *
 * Text that is not fully read gives `undefined`, so refuse it. That is an
 * unclosed quote, a syntax error such as `a &&` or `;;`, and every
 * construct in this list. A few odd texts that a shell refuses, such as
 * `>{a}<x`, are still read, with more commands than would run and never fewer:
 *
 * - `$(...)`, backticks, `$((...))`, `<(...)`, subshells, functions and
 *   anything else with an unquoted `(` or `)`
 * - `if`, `for`, `case`, `{ ...; }`, `[[`, `!`, `time` and every other
 *   reserved word at the start of a command
 * - here-documents, here-strings, `&>`, `|&`, and `>&` or `<&` with a target
 *   that is not one digit or `-`
 * - a `${...}` other than `${name}`, `${#name}` and the special parameters,
 *   `$[...]` and `$"..."`
 * - `NAME+=`, `NAME[...]=`, `{name}>` and a descriptor of several digits
 * - `$'...'` in a program name, or with `\'` in it, because `dash` would run
 *   another program or end the quote elsewhere
 * - a `$'...'` whose bytes or escapes are not text, such as `$'\xff'`
 * - a NUL or a carriage return anywhere, which some shells such as Git Bash
 *   drop, so change CRLF line ends to LF first
 * - a backslash line break right after `$`, `&`, `|`, `;`, `<` or `>`
 *
 * A variable, a glob, braces or a tilde sets `hasExpansion`. So does a
 * `$'...'` in an argument, an assignment or a redirection: a `sh` such as
 * `dash` keeps its `$` and its escapes as text, so `$'--dry-run'` reaches the
 * program as `$--dry-run` there. The value given is what bash reads.
 *
 * This reads the text of the line only. It does not say that a command is
 * safe. A program you allow can run others (`sh -c`, `eval`, `xargs`,
 * `env`, `find -exec`, `git -c`, a package script), and some bash builtins
 * run code found in a quoted argument (`let`, `declare`, `test -v`,
 * `printf -v`). Assignments such as `PATH=` change which program runs,
 * redirections write files, and earlier commands such as `alias`, `export`,
 * `cd` or `shopt` change what later words mean. The shell's own startup
 * files and aliases are not seen. `cmd.exe`, PowerShell, `zsh` and `fish`
 * are not covered.
 *
 * @example
 * parseShellCommand("npm test && git push")?.map((command) => command.arguments) // [["npm", "test"], ["git", "push"]]
 * parseShellCommand("CI=1 npm test > out.txt") // [{ assignments: [{ name: "CI", value: "1" }], arguments: ["npm", "test"], redirections: [{ operator: ">", target: "out.txt", fileDescriptor: undefined }], operator: undefined, hasExpansion: false }]
 * parseShellCommand("echo $(whoami)") // undefined
 * @see {@link splitShellArguments} Splits one command when operators are plain text.
 * @see {@link quoteShellArgument} Quotes one argument for a command line.
 */
export function parseShellCommand(
    text: string,
): ShellCommandType[] | undefined {
    // Some shells drop these, which can join what is on both sides.
    if (text.includes("\u0000") || text.includes("\r")) return undefined;

    const commands: ShellCommandType[] = [];
    let command = createCommand();
    let index = 0;
    for (;;) {
        const start = skipBlanks(text, index);
        if (start === undefined) return undefined;
        const character = text.charAt(start);
        if (character === "") break;

        if (character === "#") {
            const lineEnd = text.indexOf("\n", start);
            index = lineEnd === -1 ? text.length : lineEnd;
        } else if (character === "\n") {
            if (!isEmptyCommand(command)) {
                commands.push(command);
                command = createCommand();
            }

            index = start + 1;
        } else if (";&|".includes(character)) {
            const operator = readOperator(text, start);
            if (operator === undefined || isEmptyCommand(command)) {
                return undefined;
            }

            command.operator = operator;
            commands.push(command);
            command = createCommand();
            index = start + operator.length;
        } else if (character === "<" || character === ">") {
            const redirection = readRedirection(text, start, command);
            if (redirection === undefined) return undefined;
            index = redirection;
        } else {
            const next = readCommandWord(text, start, command);
            if (next === undefined) return undefined;
            index = next;
        }

        // A command ended by a line break is joined to the next one by `;`.
        const last = commands.at(-1);
        if (last && !last.operator && !isEmptyCommand(command)) {
            last.operator = ";";
        }
    }

    if (!isEmptyCommand(command)) {
        commands.push(command);
    } else {
        const operator = commands.at(-1)?.operator;
        if (operator === "&&" || operator === "||" || operator === "|") {
            return undefined;
        }
    }

    return commands;
}

/** A command with nothing read into it. */
function createCommand(): ShellCommandType {
    return {
        assignments: [],
        arguments: [],
        redirections: [],
        operator: undefined,
        hasExpansion: false,
    };
}

/**
 * The index of the next character that is not a space, a tab or a joined
 * line, or `undefined` for a line break that cannot be joined.
 */
function skipBlanks(text: string, from: number): number | undefined {
    let index = from;
    while (index < text.length) {
        const character = text.charAt(index);
        if (character === " " || character === "\t") {
            index += 1;
            continue;
        }
        if (!text.startsWith("\\\n", index)) break;
        if (!canJoinLine(text, index)) return undefined;
        index += 2;
    }

    return index;
}

/** Whether no command is in `command` yet. */
function isEmptyCommand(command: ShellCommandType): boolean {
    return (
        command.arguments.length === 0 &&
        command.assignments.length === 0 &&
        command.redirections.length === 0
    );
}

/**
 * Whether the backslash line break at `index` can be dropped without reading
 * on: not after a character that could join the next one into one token.
 */
function canJoinLine(text: string, index: number): boolean {
    return index === 0 || !"$&|;<>".includes(text.charAt(index - 1));
}

/** The operator at `index`, or `undefined` for `;;`, `;&`, `&>` and `|&`. */
function readOperator(
    text: string,
    index: number,
): "&&" | "||" | "|" | ";" | "&" | undefined {
    const pair = text.slice(index, index + 2);
    if (pair === "&&" || pair === "||") return pair;
    if (pair === ";;" || pair === ";&" || pair === "&>" || pair === "|&") {
        return undefined;
    }

    return text.charAt(index) as "|" | ";" | "&";
}

/**
 * Adds the redirection whose operator is at `index` to `command`, and gives
 * the index after its target.
 */
function readRedirection(
    text: string,
    index: number,
    command: ShellCommandType,
    fileDescriptor?: number,
): number | undefined {
    const pair = text.slice(index, index + 2);
    if (pair === "<<") return undefined;
    const operator = (
        [">>", ">|", "<>", "<&", ">&"].includes(pair)
            ? pair
            : text.charAt(index)
    ) as ShellRedirectionType["operator"];

    const start = skipBlanks(text, index + operator.length);
    if (start === undefined || text.charAt(start) === "#") return undefined;
    const target = readWord(text, start);
    if (target === undefined || target.next === start) return undefined;

    const isPlain = !target.isQuoted;
    if (operator === "<&" || operator === ">&") {
        if (!isPlain || !/^[\d-]$/.test(target.value)) return undefined;
    } else if (
        isPlain &&
        /^\d+$/.test(target.value) &&
        "<>".includes(text.charAt(target.next) || " ")
    ) {
        return undefined;
    }

    command.redirections.push({
        operator,
        target: target.value,
        fileDescriptor,
    });
    command.hasExpansion ||= target.hasExpansion;

    return target.next;
}

/**
 * Adds the word at `index` to `command` as an assignment, an argument or the
 * descriptor of a redirection, and gives the index after what was read.
 */
function readCommandWord(
    text: string,
    index: number,
    command: ShellCommandType,
): number | undefined {
    const word = readWord(text, index);
    // Nothing was read at `(` or `)`.
    if (word === undefined || word.next === index) return undefined;

    const following = text.charAt(word.next);
    if (!word.isQuoted && (following === "<" || following === ">")) {
        if (/^\d+$/.test(word.value)) {
            // `sh` reads only one digit as a descriptor.
            return word.value.length === 1
                ? readRedirection(text, word.next, command, Number(word.value))
                : undefined;
        }
        if (namedDescriptorExpression.test(word.value)) return undefined;
    }

    command.hasExpansion ||= word.hasExpansion;
    if (command.arguments.length === 0) {
        const plain = word.value.slice(0, word.plainLength);
        if (unreadAssignmentExpression.test(plain)) return undefined;
        if (assignmentExpression.test(plain)) {
            const equals = plain.indexOf("=");
            command.assignments.push({
                name: plain.slice(0, equals),
                value: word.value.slice(equals + 1),
            });

            return word.next;
        }
        if (word.hasAnsiQuote) return undefined;
        if (!word.isQuoted && reservedWords.has(word.value)) return undefined;
    }

    command.arguments.push(word.value);

    return word.next;
}

/**
 * The word that starts at `from`, up to a blank, a line break or an operator,
 * or `undefined` when it holds something that is not read.
 */
function readWord(text: string, from: number): WordType | undefined {
    let value = "";
    let index = from;
    let plainLength = 0;
    let isQuoted = false;
    let hasAnsiQuote = false;
    let hasExpansion = false;
    let bracketSeen = false;
    let braceSeen = false;
    let braceListSeen = false;
    let previous = "";
    while (index < text.length) {
        const character = text.charAt(index);
        if (" \t\n;&|<>()".includes(character)) break;
        if (text.startsWith("\\\n", index)) {
            if (!canJoinLine(text, index)) return undefined;
            index += 2;
            continue;
        }
        if (character === "`") return undefined;

        if (`'"$\\`.includes(character)) {
            const piece = readPiece(text, index);
            if (piece === undefined) return undefined;
            // A lone `$` or a parameter is not quoting.
            if (character !== "$" || text.charAt(index + 1) === "'") {
                isQuoted = true;
                hasAnsiQuote ||= character === "$";
            }

            value += piece.value;
            index = piece.next;
            hasExpansion ||= piece.hasExpansion;
            previous = "";
            continue;
        }

        if (character === "*" || character === "?") hasExpansion = true;
        if (character === "~") {
            const atStart = index === from;
            hasExpansion ||= atStart || previous === "=" || previous === ":";
        }
        if (character === "[") bracketSeen = true;
        if (character === "]") hasExpansion ||= bracketSeen;
        if (character === "{") braceSeen = true;
        if (character === "," || (character === "." && previous === ".")) {
            braceListSeen ||= braceSeen;
        }
        if (character === "}") hasExpansion ||= braceListSeen;

        if (!isQuoted) plainLength += 1;
        value += character;
        previous = character;
        index += 1;
    }

    return {
        value,
        next: index,
        plainLength,
        isQuoted,
        hasAnsiQuote,
        hasExpansion,
    };
}

/** What the quote, backslash or `$` at `index` stands for. */
function readPiece(text: string, index: number): PieceType | undefined {
    const character = text.charAt(index);
    if (character === "'") {
        const close = text.indexOf("'", index + 1);
        if (close === -1) return undefined;

        return {
            value: text.slice(index + 1, close),
            next: close + 1,
            hasExpansion: false,
        };
    }
    if (character === '"') return readDoubleQuoted(text, index + 1);
    if (character === "\\") {
        const escaped = text.charAt(index + 1);

        return escaped === ""
            ? undefined
            : { value: escaped, next: index + 2, hasExpansion: false };
    }
    if (text.charAt(index + 1) === "'") {
        const quoted = readAnsiQuoted(text, index + 2);
        // `sh` shells without this quote end it at the first `'`.
        if (quoted?.next !== text.indexOf("'", index + 2) + 1) return undefined;

        // `dash` reads a `$` and then plain single quotes.
        return { ...quoted, hasExpansion: true };
    }
    if (text.charAt(index + 1) === '"') return undefined;

    return readParameter(text, index);
}

/** The body of a double-quoted run, from after its opening quote. */
function readDoubleQuoted(text: string, from: number): PieceType | undefined {
    let value = "";
    let hasExpansion = false;
    let index = from;
    while (index < text.length) {
        const character = text.charAt(index);
        if (character === '"') return { value, next: index + 1, hasExpansion };
        if (character === "`") return undefined;
        if (character === "$") {
            const parameter = readParameter(text, index);
            if (parameter === undefined) return undefined;
            value += parameter.value;
            hasExpansion ||= parameter.hasExpansion;
            index = parameter.next;
            continue;
        }
        if (character === "\\") {
            const next = text.charAt(index + 1);
            if (next === "\n") {
                if (!canJoinLine(text, index)) return undefined;
                index += 2;
                continue;
            }
            if (next !== "" && '$`"\\'.includes(next)) {
                value += next;
                index += 2;
                continue;
            }
        }

        value += character;
        index += 1;
    }

    return undefined;
}

/**
 * The parameter or plain `$` at `index`, or `undefined` for `$(`, `$[` and a
 * `${...}` that is more than a name.
 */
function readParameter(text: string, index: number): PieceType | undefined {
    const next = text.charAt(index + 1);
    if (next === "(" || next === "[") return undefined;
    if (next === "{") {
        bracedParameterExpression.lastIndex = index + 1;
        if (!bracedParameterExpression.test(text)) return undefined;
        const end = bracedParameterExpression.lastIndex;

        return {
            value: text.slice(index, end),
            next: end,
            hasExpansion: true,
        };
    }

    // `$$`, `$*` and `$?` are read whole, so the second character is no glob.
    const end = specialParameterExpression.test(next) ? index + 2 : index + 1;

    return {
        value: text.slice(index, end),
        next: end,
        hasExpansion: parameterStartExpression.test(next),
    };
}
