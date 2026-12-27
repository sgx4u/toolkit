import { findHiddenCharacters } from "../find-hidden-characters/find-hidden-characters.js";
import { readTextArguments } from "../utils/arguments.util.js";
import { replaceHidden } from "../utils/replace-hidden.util.js";
import type { StripHiddenCharactersArgumentsType } from "./strip-hidden-characters.type.js";

/**
 * Removes the hidden characters from a text.
 *
 * It removes what {@link findHiddenCharacters} lists, so emoji, flags and the
 * joiners a script needs stay. A blank character is removed, not turned into a
 * space. Two halves of a character that a removal would bring together get
 * U+FFFD between them, so the result has nothing hidden left. A text with
 * nothing hidden comes back as it is.
 *
 * @example
 * stripHiddenCharacters("pay\u200Bpal"); // "paypal"
 * @example
 * stripHiddenCharacters({ text: "a\u200B\u202Eb", kinds: ["bidi"] }); // "a\u200Bb"
 * @see {@link findHiddenCharacters}
 */
export function stripHiddenCharacters(
    input: string | StripHiddenCharactersArgumentsType,
): string {
    const { text } =
        readTextArguments<StripHiddenCharactersArgumentsType>(input);

    return replaceHidden(text, findHiddenCharacters(input), () => "");
}
