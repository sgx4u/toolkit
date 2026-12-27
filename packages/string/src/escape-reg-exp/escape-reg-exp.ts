const escapedExpression =
    /^[0-9A-Za-z]|[\t\n\v\f\r^$\\.*+?()[\]{}|/,\-=<>#&!%:;@~'`"\uFEFF\u2028\u2029\p{Zs}\p{Cs}]/gu;
const syntaxExpression = /[$^\\.*+?()[\]{}|/]/u;

const controlEscapes: Readonly<Record<string, string>> = {
    "\t": "\\t",
    "\n": "\\n",
    "\v": "\\v",
    "\f": "\\f",
    "\r": "\\r",
};

/**
 * Escapes text so it can be pasted into a regular expression as a literal.
 *
 * When `RegExp.escape` is a function, that function is called. Otherwise
 * the ES2025 algorithm is used. A leading ASCII letter or decimal digit
 * becomes `\xHH`. Syntax characters and `/` get a backslash. Nothing
 * throws and no input is mutated.
 *
 * @example
 * escapeRegExp("foo.bar") // "\\x66oo\\.bar"
 * escapeRegExp("a+b") // "\\x61\\+b"
 * escapeRegExp("") // ""
 * @see {@link escapeJavaScriptString} Escapes text for a JavaScript string.
 * @see {@link escapeSqlLike} Escapes text for a SQL LIKE pattern.
 */
export function escapeRegExp(text: string): string {
    const { escape } = RegExp as { escape?: (text: string) => string };

    return typeof escape === "function"
        ? escape(text)
        : text.replace(escapedExpression, escapeCharacter);
}

/** The ES2025 escape of one character that needs one. */
function escapeCharacter(character: string): string {
    const controlEscape = controlEscapes[character];
    if (controlEscape !== undefined) return controlEscape;
    if (syntaxExpression.test(character)) return `\\${character}`;

    const code = character.charCodeAt(0);
    const digits = code.toString(16);

    return code <= 0xff
        ? `\\x${digits.padStart(2, "0")}`
        : `\\u${digits.padStart(4, "0")}`;
}
