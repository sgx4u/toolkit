import {
    canFormatDotenvValue,
    endsWithEscapedQuote,
    formatDotenvLine,
    isDotenvKey,
    listDotenvEntries,
    normalizeDotenv,
    readDotenv,
} from "../utils/dotenv.util.js";
import type { DotenvEntryType } from "../utils/dotenv.util.js";
import type { UpdateDotenvArgumentsType } from "./update-dotenv.type.js";

/** One key to set, or to remove when `value` is `undefined`. */
type ChangeType = { key: string; value: string | undefined };

/**
 * Changes, adds or removes values of `.env` text and keeps the rest.
 *
 * Comments, blank lines, the order, `export`, a comment after a value and the
 * line breaks stay as they are. A changed value is quoted as `formatDotenv`
 * quotes it, and a value that is already there keeps its line untouched. Of a
 * key that is written twice the last line is changed, because it is the one
 * that counts. A key the text does not have is added at the end. `undefined`
 * removes every line of the key, and leaves the comment lines above it.
 *
 * Either every change is made or none: the result is `undefined` when a key or
 * a value is one `formatDotenv` cannot write, or when a change would alter how
 * another line is read. Nothing throws and no input is mutated.
 *
 * @returns The changed text, or `undefined` when a change cannot be written.
 * @example
 * updateDotenv({ text: "# api\nexport PORT=3000 # local\n", values: { PORT: "80", HOST: "a.test" } })
 * // "# api\nexport PORT=80 # local\nHOST=a.test\n"
 * updateDotenv({ text: "A=1\nB=2\n", values: { A: undefined } }) // "B=2\n"
 * updateDotenv({ text: "A=1\n", values: { "no key": "x" } }) // undefined
 * @see {@link parseDotenv} Reads the values.
 * @see {@link formatDotenv} Writes a record as a whole file.
 */
export function updateDotenv({
    text,
    values,
}: UpdateDotenvArgumentsType): string | undefined {
    const current = readDotenv(text);
    const changes: ChangeType[] = Object.keys(values)
        .map((key) => ({ key, value: values[key] }))
        .filter(({ key, value }) => value !== current[key]);
    const canWrite = changes.every(
        ({ key, value }) =>
            value === undefined ||
            (isDotenvKey(key) && canFormatDotenvValue(value)),
    );
    if (!canWrite) return undefined;

    const result = applyChanges(text, changes);

    return readsAs(result, current, changes) ? result : undefined;
}

/** The text with the changes written into its lines. */
function applyChanges(text: string, changes: readonly ChangeType[]): string {
    if (changes.length === 0) return text;

    const source = normalizeDotenv(text);
    const entries = listDotenvEntries(source);
    const lastEntries = new Map(entries.map((entry) => [entry.key, entry]));
    const changed = new Map(changes.map(({ key, value }) => [key, value]));
    // The quotes of values that end with `\`, which a later line must not use.
    const open = new Set<string>();
    for (const { key, value, valueEnd } of entries) {
        const quote = source.charAt(valueEnd - 1);
        if (!changed.has(key) && value.endsWith("\\") && /["'`]/u.test(quote)) {
            open.add(quote);
        }
    }

    const textIndexes = listTextIndexes(text);
    let result = "";
    let copied = 0;
    for (const entry of entries) {
        if (!changed.has(entry.key)) continue;
        const value = changed.get(entry.key);
        let start = entry.keyStart;
        let end = entry.valueEnd;
        let written = "";
        if (value === undefined) {
            start = source.lastIndexOf("\n", start) + 1;
            end = entry.next;
        } else if (lastEntries.get(entry.key) === entry) {
            written = writeChange(source, entry, value, open);
        } else {
            continue;
        }

        result += text.slice(copied, textIndexes[start]) + written;
        copied = textIndexes[end]!;
    }

    result += text.slice(copied);

    const lineEnding = /\r\n|\r|\n/u.exec(text)?.[0] ?? "\n";
    for (const { key, value } of changes) {
        if (value === undefined || lastEntries.has(key)) continue;
        if (!/^\uFEFF?$|[\r\n]$/u.test(result)) result += lineEnding;
        result += writeAssignment(key, value, open) + lineEnding;
    }

    return result;
}

/** The index in `text` of every index in its normalized source. */
function listTextIndexes(text: string): number[] {
    const indexes: number[] = [];
    const start = text.startsWith("\uFEFF") ? 1 : 0;
    for (let index = start; index <= text.length; index += 1) {
        if (text[index] !== "\n" || text[index - 1] !== "\r")
            indexes.push(index);
    }

    return indexes;
}

/** The assignment with another value, up to where the old value ended. */
function writeChange(
    source: string,
    entry: DotenvEntryType,
    value: string,
    open: Set<string>,
): string {
    const after = source.slice(entry.valueEnd);
    // After `KEY=` with nothing, a quote on a later line would be read as the
    // value.
    if (value === "" && /^\s*["'`]/u.test(after)) return `${entry.key}=''`;

    // A value that ends with `\` must not be closed by a quote further down.
    const avoided = new Set(open);
    if (endsWithEscapedQuote(value)) {
        for (const quote of ["'", '"', "`"]) {
            if (after.includes(quote)) avoided.add(quote);
        }
    }

    return writeAssignment(entry.key, value, open, avoided);
}

/**
 * One `KEY=value` line. The quote of a value that ends with `\` is added to
 * `open`.
 */
function writeAssignment(
    key: string,
    value: string,
    open: Set<string>,
    avoided: ReadonlySet<string> = open,
): string {
    const line = formatDotenvLine(key, value, avoided);
    if (endsWithEscapedQuote(value)) {
        open.add(line.charAt(key.length + 1));
    }

    return line;
}

/** Whether `text` holds the current values with the changes and no other. */
function readsAs(
    text: string,
    current: Readonly<Record<string, string>>,
    changes: readonly ChangeType[],
): boolean {
    const expected = new Map(Object.entries(current));
    for (const { key, value } of changes) {
        if (value === undefined) expected.delete(key);
        else expected.set(key, value);
    }

    const read = Object.entries(readDotenv(text));

    return (
        read.length === expected.size &&
        read.every(([key, value]) => expected.get(key) === value)
    );
}
