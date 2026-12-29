import { readTextArguments } from "../utils/arguments.util.js";
import {
    listDotenvEntries,
    normalizeDotenv,
    readDotenv,
} from "../utils/dotenv.util.js";
import type { ParseDotenvArgumentsType } from "./parse-dotenv.type.js";

/** The name in `$NAME`, read at `lastIndex`. */
const namePattern = /[A-Za-z_]\w*/y;

/** An operator inside `${...}`, read at `lastIndex`. */
const operatorPattern = /:?[-+]/y;

/** Deepest nested `${...}` expansion that is still expanded. */
const maximumExpansionDepth = 256;

/** Longest expanded value that is kept; a longer expansion stays as written. */
const maximumExpandedLength = 1_000_000;

/**
 * Reads a `.env` file the way the `dotenv` package parses it.
 *
 * The call takes the bare text or one arguments object. `KEY=value` and
 * `KEY: value` are read, with or without `export ` before them, and a line
 * break may sit between the key and `=`. Blank lines, `#` comment lines and
 * malformed lines are skipped. The later of two equal keys wins. The result has
 * a null prototype, so a key such as `__proto__` is safe.
 *
 * An unquoted value ends at `#` or at the line end and is trimmed. A value in
 * `"`, `'` or backticks may hold `#` and span lines; one matching pair of
 * outer quotes is removed, so `KEY='foo'bar'` gives `foo'bar` and `KEY='''`
 * gives `'`. An escaped quote inside quotes keeps its backslash. `\n` and
 * `\r` become line breaks only in a value that starts with `"`.
 *
 * `\r\n` and a lone `\r` are line breaks, as in `dotenv.parse`. U+2028 and
 * U+2029 do not end a line here, though `dotenv` can start an assignment or end
 * a comment at one.
 *
 * With `expand`, `${NAME}` and `$NAME` are replaced from the lines above and
 * from `variables`, and `\$` becomes `$`. `${NAME:-default}` and
 * `${NAME-default}` supply a default, and `${NAME:+alt}` and `${NAME+alt}` an
 * alternative. The operator is read only at the top level of the `${...}` body,
 * so a nested expansion may hold its own. A value that names itself reads
 * `variables`, so `HOST=${HOST:-localhost}` keeps a value given there. Nested
 * expansion stops after 256 levels. A value that would expand to more than
 * 1,000,000 characters is kept as written. Nothing throws and no input is
 * mutated.
 *
 * @returns A record of keys to values.
 * @example
 * parseDotenv("HELLO=world") // { HELLO: "world" }
 * parseDotenv("A=1\nB=$A") // { A: "1", B: "$A" }
 * parseDotenv({ text: "A=1\nB=$A", expand: true }) // { A: "1", B: "1" }
 * @see {@link formatDotenv} Writes a record this function can read back.
 * @see {@link parseLogfmt} Reads one logfmt line of `key=value` fields.
 * @see {@link updateDotenv} Changes values and keeps comments.
 */
export function parseDotenv(
    input: string | ParseDotenvArgumentsType,
): Record<string, string> {
    const {
        text,
        expand = false,
        variables,
    } = readTextArguments<ParseDotenvArgumentsType>(input);

    return expand ? expandDotenv(text, variables) : readDotenv(text);
}

/** The values with `${NAME}` and `$NAME` replaced, line by line. */
function expandDotenv(
    text: string,
    variables: Readonly<Record<string, string>> | undefined,
): Record<string, string> {
    // The record keeps the order of the keys, which `earlier` does not.
    const values = readDotenv(text);
    const earlier = Object.create(null) as Record<string, string>;
    for (const { key, value } of listDotenvEntries(normalizeDotenv(text))) {
        // A value that names its own key reads `variables`.
        delete earlier[key];
        const expanded = expandValue(value, earlier, variables) ?? value;
        earlier[key] = expanded;
        values[key] = expanded;
    }

    return values;
}

/** Expands one value, or gives `undefined` when it gets too long. */
function expandValue(
    text: string,
    earlier: Readonly<Record<string, string>>,
    variables: Readonly<Record<string, string>> | undefined,
    depth = 0,
): string | undefined {
    if (depth > maximumExpansionDepth) return text;

    const closers = findClosingBraces(text);
    let result = "";
    let index = 0;
    while (index < text.length) {
        const expansion = readExpansion(text, index, closers);
        if (expansion !== undefined) {
            const resolved = resolveName(expansion, earlier, variables, depth);
            if (resolved === undefined) return undefined;
            result += resolved;
            index = expansion.next;
        } else {
            // `\$` is a plain `$`.
            if (text.startsWith("\\$", index)) index += 1;
            result += text.charAt(index);
            index += 1;
        }
        if (result.length > maximumExpandedLength) return undefined;
    }

    return result;
}

/** A `$NAME` or `${...}`. */
type ExpansionType = {
    name: string;
    /** `:-`, `-`, `:+` or `+`, or `""` without one. */
    operator: string;
    /** The text after the operator. */
    fallback: string;
    /** Where the text after it starts. */
    next: number;
};

/** The index of the `}` that closes each `{`, for those that are closed. */
function findClosingBraces(text: string): Map<number, number> {
    const closers = new Map<number, number>();
    const open: number[] = [];
    for (let index = 0; index < text.length; index += 1) {
        const character = text.charAt(index);
        if (character === "{") open.push(index);
        else if (character === "}") {
            const start = open.pop();
            if (start !== undefined) closers.set(start, index);
        }
    }

    return closers;
}

/** Reads the `$NAME` or `${...}` at `start`, if one is there. */
function readExpansion(
    text: string,
    start: number,
    closers: ReadonlyMap<number, number>,
): ExpansionType | undefined {
    if (text.charAt(start) !== "$") return undefined;
    if (text.charAt(start + 1) === "{") {
        const end = closers.get(start + 1);
        if (end === undefined) return undefined;

        return { ...readBodyParts(text.slice(start + 2, end)), next: end + 1 };
    }

    namePattern.lastIndex = start + 1;
    const name = namePattern.exec(text)?.[0];
    if (name === undefined) return undefined;

    return { name, operator: "", fallback: "", next: start + 1 + name.length };
}

/** Name, operator and fallback of a `${...}` body, operators at top level. */
function readBodyParts(body: string): Omit<ExpansionType, "next"> {
    const closers = findClosingBraces(body);
    let index = 0;
    while (index < body.length) {
        const end =
            body.charAt(index) === "$" ? closers.get(index + 1) : undefined;
        if (end !== undefined) {
            index = end + 1;
            continue;
        }

        operatorPattern.lastIndex = index;
        const operator = operatorPattern.exec(body)?.[0];
        if (operator !== undefined) {
            return {
                name: body.slice(0, index),
                operator,
                fallback: body.slice(index + operator.length),
            };
        }

        index += 1;
    }

    return { name: body, operator: "", fallback: "" };
}

/**
 * Looks up a name in earlier keys, then `variables`. A value is not among the
 * earlier ones while it is expanded, so its own name is read from `variables`.
 */
function resolveName(
    { name, operator, fallback }: ExpansionType,
    earlier: Readonly<Record<string, string>>,
    variables: Readonly<Record<string, string>> | undefined,
    depth: number,
): string | undefined {
    // Only its own keys, so `$constructor` is not a function.
    const given =
        variables !== undefined && Object.hasOwn(variables, name)
            ? variables[name]
            : undefined;
    const value = earlier[name] ?? given;
    if (operator === "") return value ?? "";

    // With a colon, an empty value counts as missing.
    const isSet =
        value !== undefined && !(value === "" && operator.startsWith(":"));
    const isAlternative = operator.endsWith("+");
    if (isSet === isAlternative) {
        return expandValue(fallback, earlier, variables, depth + 1);
    }

    return isAlternative ? "" : value;
}
