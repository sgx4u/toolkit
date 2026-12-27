import { readTextArguments } from "../utils/arguments.util.js";
import type {
    IniDocumentType,
    IniValuesType,
    ParseIniArgumentsType,
} from "./parse-ini.type.js";

/**
 * Reads INI text, such as `.npmrc`, `.editorconfig`, `php.ini`, a git config
 * or a systemd unit.
 *
 * A line is `key = value`, or `key: value` when it holds no `=`. Spaces around
 * a key and a value are dropped, and so is one pair of quotes around a value;
 * a backslash is an ordinary character. A key without a value gives `""`. A
 * key that repeats in one section gives a list, as `parseQueryString` of
 * `@sgx4u/http` does, and `key[]` keeps its brackets. Two sections with one
 * name are one. Section names are not split: `[a.b]` is `"a.b"` and
 * `[remote "origin"]` is `'remote "origin"'`. Blank lines, lines that start
 * with `;` or `#` and lines that start with `=` are skipped. Every value is
 * text. The records have no prototype, so a key such as `__proto__` is safe.
 * Nothing throws and no input is mutated.
 *
 * @example
 * parseIni("a = 1\n[server]\nport = 80") // { values: { a: "1" }, sections: { server: { port: "80" } } }
 * parseIni("host = a\nhost = b").values // { host: ["a", "b"] }
 * parseIni({ text: "a = 1 ; one", inlineComments: true }).values // { a: "1" }
 * @see {@link formatIni} Writes an INI file.
 * @see {@link parseToml} Reads TOML, which has types and nesting.
 */
export function parseIni(
    input: string | ParseIniArgumentsType,
): IniDocumentType {
    const { text, inlineComments = false } =
        readTextArguments<ParseIniArgumentsType>(input);
    const values = createRecord<string | string[]>();
    const sections = createRecord<IniValuesType>();
    let current = values;

    for (const rawLine of text.replace(/^\uFEFF/, "").split(/\r\n|\r|\n/)) {
        const line = rawLine.trim();
        if (line === "" || line.startsWith(";") || line.startsWith("#")) {
            continue;
        }

        const section = readSection(line, inlineComments);
        if (section !== undefined) {
            current = sections[section] ??= createRecord();
            continue;
        }

        const equals = line.indexOf("=");
        const separator = equals === -1 ? line.indexOf(":") : equals;
        const key =
            separator === -1
                ? stripComment(line, inlineComments)
                : line.slice(0, separator).trim();
        if (key === "") continue;
        const value =
            separator === -1
                ? ""
                : readValue(line.slice(separator + 1).trim(), inlineComments);
        addValue({ values: current, key, value });
    }

    return { values, sections };
}

/** An empty record without a prototype. */
function createRecord<Value>(): Record<string, Value> {
    return Object.create(null) as Record<string, Value>;
}

/** The name in a section header, or `undefined` for another line. */
function readSection(
    line: string,
    inlineComments: boolean,
): string | undefined {
    if (!line.startsWith("[")) return undefined;
    const header = stripComment(line, inlineComments);

    return header.endsWith("]") ? header.slice(1, -1).trim() : undefined;
}

/** Reads a value without the quotes or the comment around it. */
function readValue(text: string, inlineComments: boolean): string {
    const quote = text.charAt(0);
    if (quote !== '"' && quote !== "'") {
        return stripComment(text, inlineComments);
    }
    if (text.length > 1 && text.endsWith(quote)) return text.slice(1, -1);

    const end = inlineComments ? text.indexOf(quote, 1) : -1;
    const isClosed = end !== -1 && /^\s*[;#]/.test(text.slice(end + 1));

    return isClosed ? text.slice(1, end) : stripComment(text, inlineComments);
}

/** Drops a comment that follows a space, when the file has such comments. */
function stripComment(text: string, inlineComments: boolean): string {
    if (!inlineComments) return text;
    const start = /(?:^|\s)[;#]/.exec(text)?.index ?? text.length;

    return text.slice(0, start).trimEnd();
}

/** Sets a value, or adds it to the list of a key that repeats. */
function addValue({
    values,
    key,
    value,
}: {
    values: IniValuesType;
    key: string;
    value: string;
}): void {
    const existing = values[key];
    if (existing === undefined) values[key] = value;
    else if (Array.isArray(existing)) existing.push(value);
    else values[key] = [existing, value];
}
