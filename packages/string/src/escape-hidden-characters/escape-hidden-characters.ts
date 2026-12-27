import { findHiddenCharacters } from "../find-hidden-characters/find-hidden-characters.js";
import { readTextArguments } from "../utils/arguments.util.js";
import { replaceHidden } from "../utils/replace-hidden.util.js";
import type { EscapeHiddenCharactersArgumentsType } from "./escape-hidden-characters.type.js";

/**
 * Writes each hidden character as `<U+200B>`, so a person can see it.
 *
 * It marks what {@link findHiddenCharacters} lists and leaves the rest of the
 * text as it is. The result is for showing, such as in a log or a review
 * screen; it cannot be turned back reliably.
 *
 * @example
 * escapeHiddenCharacters("pay\u200Bpal"); // "pay<U+200B>pal"
 * @see {@link findHiddenCharacters}
 */
export function escapeHiddenCharacters(
    input: string | EscapeHiddenCharactersArgumentsType,
): string {
    const { text } =
        readTextArguments<EscapeHiddenCharactersArgumentsType>(input);

    return replaceHidden(
        text,
        findHiddenCharacters(input),
        ({ codePoint }) =>
            `<U+${codePoint.toString(16).toUpperCase().padStart(4, "0")}>`,
    );
}
