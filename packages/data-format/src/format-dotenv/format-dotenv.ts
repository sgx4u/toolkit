import {
    canFormatDotenvValue,
    endsWithEscapedQuote,
    formatDotenvLine,
    isDotenvKey,
} from "../utils/dotenv.util.js";

/**
 * Writes a record as `.env` text, one `KEY=value` line each.
 *
 * Keys are written in the order of the record. A value that needs it is quoted
 * so that {@link parseDotenv} gives the same value back. A carriage return is
 * written as `\r` inside double quotes, because a raw one is a line break to
 * `dotenv.parse`. A double-quoted value expands `\n` and `\r`, so a value that
 * holds a backslash followed by `n` or `r` is written in `'` or backticks.
 * `$` is written as it is, so `parseDotenv` with `expand` still expands
 * `$NAME`.
 *
 * What dotenv could not read back is left out:
 * - a key that is not a dotenv key;
 * - a value that needs quotes and holds `"`, `'` and a backtick, because dotenv
 *   keeps the backslash of an escaped quote;
 * - a value that holds a carriage return together with `"`, or with a backslash
 *   followed by `n` or `r`;
 * - a value that needs quotes and holds a backslash followed by `n` or `r`
 *   together with `'` and a backtick.
 *
 * After a quoted value that ends with `\`, `dotenv.parse` can read on to a
 * later line that ends with the same quote. A later value then uses another
 * quote, and a key whose line would still end with that quote is left out.
 * Nothing throws and no input is mutated.
 *
 * @example
 * formatDotenv({ HELLO: "world" }) // "HELLO=world\n"
 * formatDotenv({ NOTE: "a # b" }) // "NOTE='a # b'\n"
 * formatDotenv({}) // ""
 * @see {@link parseDotenv} Reads the text this function writes.
 * @see {@link formatLogfmt} Writes a record as one logfmt line.
 * @see {@link updateDotenv} Changes values of a text that exists.
 */
export function formatDotenv(values: Readonly<Record<string, string>>): string {
    // A later line ending in one of these quotes would be read as part of
    // the earlier value that ends with `\`.
    const avoidedQuotes = new Set<string>();
    let result = "";
    for (const key of Object.keys(values)) {
        const value = values[key] ?? "";
        if (!isDotenvKey(key) || !canFormatDotenvValue(value)) continue;
        const line = formatDotenvLine(key, value, avoidedQuotes);
        if (endsWithQuote(line, avoidedQuotes)) continue;
        result += `${line}\n`;
        if (endsWithEscapedQuote(value)) {
            avoidedQuotes.add(line.charAt(key.length + 1));
        }
    }

    return result;
}

/** Whether a written line ends with one of `quotes`, before a comment or not. */
function endsWithQuote(line: string, quotes: ReadonlySet<string>): boolean {
    for (const quote of quotes) {
        if (new RegExp(`${quote}\\s*(?:#.*)?$`, "m").test(line)) return true;
    }

    return false;
}
