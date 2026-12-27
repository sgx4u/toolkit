import { unescapeHtmlEntityText } from "../utils/html-entities.util.js";
import type { UnescapeHtmlEntitiesArgumentsType } from "./unescape-html-entities.type.js";

/**
 * Decodes HTML character references in the text.
 *
 * The call takes the text itself or one arguments object. The default
 * level is `"html5"`. Named references use the selected level. Names in
 * the HTML optional semicolon list may omit the semicolon, and so may
 * numeric references. Decimal (`&#60;`) and hexadecimal (`&#x3C;`) forms
 * are both accepted. Numeric references follow the HTML rules: zero, a
 * surrogate, or a value above `U+10FFFF` becomes `U+FFFD`, and `0x80` to
 * `0x9F` are read as Windows-1252. An unknown reference is left unchanged.
 * Nothing throws and no input is mutated.
 *
 * @example
 * unescapeHtmlEntities("&amp;") // "&"
 * unescapeHtmlEntities("&amp") // "&"
 * unescapeHtmlEntities("&#60;") // "<"
 * unescapeHtmlEntities({ text: "&notit", level: "html5" }) // "¬it"
 * unescapeHtmlEntities({ text: "&apos;", level: "html4" }) // "&apos;"
 * @see {@link escapeHtmlEntities} Writes named and numeric references.
 * @see {@link unescapeHtml} Reverses only the five markup escapes.
 */
export function unescapeHtmlEntities(
    input: string | UnescapeHtmlEntitiesArgumentsType,
): string {
    const { text, level = "html5" }: UnescapeHtmlEntitiesArgumentsType =
        typeof input === "string" ? { text: input } : input;

    return unescapeHtmlEntityText({ text, level });
}
