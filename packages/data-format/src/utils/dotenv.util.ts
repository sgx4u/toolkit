/**
 * Shared `.env` parse and write helpers for {@link parseDotenv},
 * {@link formatDotenv} and {@link updateDotenv}.
 */

const keyExpression = /^[\w.-]+$/u;

/** Whether dotenv can read `key` back. */
export function isDotenvKey(key: string): boolean {
    return keyExpression.test(key);
}

/**
 * Whether `formatDotenv` can write `value` so a parse gives the same text: it
 * needs no quotes, or one of the three quotes can hold it.
 */
export function canFormatDotenvValue(value: string): boolean {
    return !needsDotenvQuotes(value) || listWritableQuotes(value).length > 0;
}

/** Whether `value` must be quoted to survive a parse. */
function needsDotenvQuotes(value: string): boolean {
    return value !== value.trim() || /[#\r\n]|^["'`]/u.test(value);
}

/**
 * The quotes that can hold `value`, the preferred one first. dotenv keeps the
 * backslash of an escaped quote, so a value cannot hold its own quote. Only
 * double quotes expand `\n` and `\r`: a carriage return needs them, and a
 * value with a backslash before an `n` or `r` cannot take them.
 */
function listWritableQuotes(value: string): string[] {
    const hasEscapedBreak = /\\[nr]/u.test(value);
    const quotes = value.includes("\r") ? ['"'] : ["'", '"', "`"];

    return quotes.filter(
        (quote) =>
            !value.includes(quote) && !(quote === '"' && hasEscapedBreak),
    );
}

/** One `KEY=value` assignment and its place in the text. */
export type DotenvEntryType = {
    /** The key. */
    key: string;
    /** The value as `dotenv.parse` reads it. */
    value: string;
    /** Where the key starts. */
    keyStart: number;
    /** Where the written value ends, before trailing space and a comment. */
    valueEnd: number;
    /** Where the line after the assignment starts. */
    next: number;
};

/**
 * Reads `.env` text the way `dotenv.parse` does, into a null-prototype
 * record.
 */
export function readDotenv(text: string): Record<string, string> {
    const values: Record<string, string> = Object.create(null) as Record<
        string,
        string
    >;
    for (const entry of listDotenvEntries(normalizeDotenv(text))) {
        values[entry.key] = entry.value;
    }

    return values;
}

/** The text without a BOM and with `\n` as its only line break. */
export function normalizeDotenv(text: string): string {
    return text
        .replace(/^\uFEFF/u, "")
        .replaceAll("\r\n", "\n")
        .replaceAll("\r", "\n");
}

/** The assignments of text that `normalizeDotenv` returned, in file order. */
export function listDotenvEntries(source: string): DotenvEntryType[] {
    const entries: DotenvEntryType[] = [];
    let index = 0;
    while (index < source.length) {
        index = skipSpace(source, index);
        if (index >= source.length) break;
        const statementStart = index;
        if (source.charAt(index) === "#") {
            index = skipLine(source, index);
            continue;
        }
        if (source.startsWith("export", index)) {
            const after = index + 6;
            if (after < source.length && isSpace(source.charAt(after))) {
                // With no key after it, `export` is itself the key.
                const next = skipSpace(source, after);
                if (isKeyCharacter(source.charAt(next))) index = next;
            }
        }

        const keyStart = index;
        while (index < source.length && isKeyCharacter(source.charAt(index))) {
            index += 1;
        }

        if (index === keyStart) {
            // From where the line began, so an `export` alone on it does not
            // take the next line with it.
            index = skipLine(source, statementStart);
            continue;
        }

        const key = source.slice(keyStart, index);
        const afterKey = index;
        index = skipSpace(source, afterKey);
        const separator = source.charAt(index);
        if (separator === "=") {
            index += 1;
        } else if (
            source.charAt(afterKey) === ":" &&
            afterKey + 1 < source.length &&
            isSpace(source.charAt(afterKey + 1))
        ) {
            index = afterKey + 2;
        } else {
            index = skipLine(source, statementStart);
            continue;
        }

        const parsed = readValue(source, index);
        // After `KEY:` at the end of a line, dotenv reads a blank or comment line
        // that follows as part of the assignment. It is not one of its lines.
        if (parsed.valueEnd === index && source.charAt(index - 1) === "\n") {
            parsed.valueEnd = index - 1;
            parsed.next = index;
        }

        entries.push({ key, keyStart, ...parsed });
        index = parsed.next;
    }

    return entries;
}

/** Skips spaces, including line breaks. */
function skipSpace(text: string, index: number): number {
    while (index < text.length && isSpace(text.charAt(index))) index += 1;

    return index;
}

/** Skips to the next line. */
function skipLine(text: string, index: number): number {
    const next = text.indexOf("\n", index);

    return next < 0 ? text.length : next + 1;
}

/** Whether `character` is whitespace dotenv skips. */
function isSpace(character: string): boolean {
    return /\s/u.test(character);
}

/** Whether `character` may appear in a dotenv key. */
function isKeyCharacter(character: string): boolean {
    return /[\w.-]/u.test(character);
}

/** Reads one value starting at `index`. */
function readValue(
    source: string,
    start: number,
): { value: string; valueEnd: number; next: number } {
    const read =
        readQuotedAlternative(source, start) ?? readUnquotedRaw(source, start);

    return {
        value: finishDotenvValue(read.raw),
        valueEnd: start + read.raw.trimEnd().length,
        next: read.next,
    };
}

/**
 * Matches dotenv's quoted alternative in linear time: optional spaces, a
 * quoted body, then a tail that can end the line. The closer is the
 * furthest quote whose tail can end the line, which is the same choice
 * dotenv's greedy `\\quote` alternative makes after backtracking.
 */
function readQuotedAlternative(
    source: string,
    start: number,
): { raw: string; next: number } | undefined {
    const index = skipSpace(source, start);
    const quote = source.charAt(index);
    if (quote !== "'" && quote !== '"' && quote !== "`") return undefined;

    const closer = findQuotedCloser(source, index, quote);
    if (closer < 0) return undefined;

    return {
        raw: source.slice(start, closer + 1),
        next: skipLine(source, closer + 1),
    };
}

/** Finds the furthest quoted-value closer whose tail can end the line. */
function findQuotedCloser(
    source: string,
    start: number,
    quote: string,
): number {
    const candidates: number[] = [];
    for (let index = start + 1; index < source.length; index += 1) {
        if (source.charAt(index) !== quote) continue;
        candidates.push(index);
        if (source.charAt(index - 1) !== "\\") break;
    }

    for (let offset = candidates.length - 1; offset >= 0; offset -= 1) {
        const candidate = candidates[offset] as number;
        if (isQuotedValueTail(source, candidate + 1)) return candidate;
    }

    return -1;
}

/** Reads an unquoted value, which may be empty, up to a `#` or the line end. */
function readUnquotedRaw(
    source: string,
    start: number,
): { raw: string; next: number } {
    let end = start;
    while (end < source.length && !"#\n".includes(source.charAt(end))) end += 1;

    return { raw: source.slice(start, end), next: skipLine(source, end) };
}

/**
 * Trims, strips one pair of matching outer quotes, and expands `\\n` and
 * `\\r` only when the trimmed value started with `"`.
 */
function finishDotenvValue(raw: string): string {
    const written = raw.trim();
    const isQuoted =
        written.length > 1 &&
        /^["'`]/u.test(written) &&
        written.endsWith(written.charAt(0));
    const value = isQuoted ? written.slice(1, -1) : written;

    return written.startsWith('"')
        ? value.replaceAll("\\n", "\n").replaceAll("\\r", "\r")
        : value;
}

/** Whether the rest of the line can follow a closing quote. */
function isQuotedValueTail(source: string, start: number): boolean {
    const index = skipInlineSpace(source, start);
    if (index >= source.length) return true;
    const character = source.charAt(index);

    return character === "\n" || character === "#";
}

/**
 * Writes one `.env` assignment that {@link readDotenv} can read back. A quote
 * among `avoidedQuotes` is taken only when no other can hold the value.
 */
export function formatDotenvLine(
    key: string,
    value: string,
    avoidedQuotes: ReadonlySet<string>,
): string {
    if (!needsDotenvQuotes(value)) return `${key}=${value}`;

    const quotes = listWritableQuotes(value);
    const quote =
        quotes.find((allowed) => !avoidedQuotes.has(allowed)) ?? quotes[0]!;

    return `${key}=${quote}${quote === '"' ? escapeDouble(value) : value}${quote}`;
}

/**
 * Whether `value` is written in quotes and ends with `\`. dotenv then takes
 * the closing quote for an escaped one when a later line ends with that quote.
 */
export function endsWithEscapedQuote(value: string): boolean {
    return value.endsWith("\\") && needsDotenvQuotes(value);
}

/** Escapes `\n` and `\r` for a double-quoted dotenv value. */
function escapeDouble(value: string): string {
    return value.replaceAll("\r", "\\r").replaceAll("\n", "\\n");
}

/** Skips whitespace up to the end of the line. */
function skipInlineSpace(text: string, index: number): number {
    while (
        index < text.length &&
        text.charAt(index) !== "\n" &&
        isSpace(text.charAt(index))
    ) {
        index += 1;
    }

    return index;
}
