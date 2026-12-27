import { readTextArguments } from "../utils/arguments.util.js";
import { quoteCharacters } from "../constants/quote-characters.constant.js";
import type { UnquoteStringArgumentsType } from "./unquote-string.type.js";

/**
 * Removes one matching surrounding quote pair and unescapes it.
 *
 * The call takes the text itself or one arguments object. Backslashes and
 * the chosen quote are unescaped, and in backticks `$` too. A string that
 * is not wrapped in the chosen quote is returned unchanged. When `style`
 * is omitted, the first and last characters must be the same `"`, `'`, or
 * backtick. Nothing throws and no input is mutated.
 *
 * @example
 * unquoteString('"a"') // "a"
 * unquoteString("a") // "a"
 * unquoteString({ text: "'a'", style: "double" }) // "'a'"
 * @see {@link quoteString} Wraps text in quotes and escapes that quote.
 */
export function unquoteString(
    input: string | UnquoteStringArgumentsType,
): string {
    const { text, style } =
        readTextArguments<UnquoteStringArgumentsType>(input);
    const quote =
        style === undefined
            ? /^["'`]/u.exec(text)?.[0]
            : quoteCharacters[style];
    if (quote === undefined || !isWrapped(text, quote)) return text;

    return unescapeQuoted(text.slice(1, -1), quote);
}

/** Whether `text` starts and ends with `quote`. */
function isWrapped(text: string, quote: string): boolean {
    return text.length >= 2 && text.startsWith(quote) && text.endsWith(quote);
}

/**
 * Turns `\\`, an escaped quote, and `\$` in backticks back into the
 * original characters. Other backslash pairs are left as written.
 */
function unescapeQuoted(text: string, quote: string): string {
    return text.replace(/\\([\\"'`$])/gu, (pair, escaped: string) => {
        const isEscaped =
            escaped === "\\" ||
            escaped === quote ||
            (escaped === "$" && quote === "`");

        return isEscaped ? escaped : pair;
    });
}
