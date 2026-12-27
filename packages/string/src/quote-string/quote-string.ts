import { readTextArguments } from "../utils/arguments.util.js";
import { quoteCharacters } from "../constants/quote-characters.constant.js";
import type { QuoteStringArgumentsType } from "./quote-string.type.js";

/**
 * Wraps text in quotes and escapes that quote and backslashes inside it.
 *
 * The call takes the text itself or one arguments object. In backticks,
 * `${` is escaped too, so it does not start a substitution. The default
 * style is a double quote. Nothing throws and no input is mutated.
 *
 * @example
 * quoteString("a") // "\"a\""
 * quoteString({ text: "a", style: "single" }) // "'a'"
 * quoteString({ text: "${a}`", style: "backtick" }) // "`\\${a}\\``"
 * @see {@link unquoteString} Removes one matching surrounding quote pair.
 */
export function quoteString(input: string | QuoteStringArgumentsType): string {
    const { text, style = "double" } =
        readTextArguments<QuoteStringArgumentsType>(input);
    const quote = quoteCharacters[style];
    const escaped = text
        .replaceAll("\\", "\\\\")
        .replaceAll(quote, `\\${quote}`);
    const body = quote === "`" ? escaped.replaceAll("${", "\\${") : escaped;

    return quote + body + quote;
}
