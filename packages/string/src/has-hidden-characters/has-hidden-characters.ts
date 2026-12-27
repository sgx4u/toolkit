import { findHiddenCharacters } from "../find-hidden-characters/find-hidden-characters.js";
import type { HasHiddenCharactersArgumentsType } from "./has-hidden-characters.type.js";

/**
 * Tells whether a text holds a hidden character.
 *
 * It is `true` when {@link findHiddenCharacters} would list something, and
 * `false` for an empty text.
 *
 * @example
 * hasHiddenCharacters("pay\u200Bpal"); // true
 * hasHiddenCharacters("👨‍👩‍👧"); // false
 * @see {@link findHiddenCharacters}
 */
export function hasHiddenCharacters(
    input: string | HasHiddenCharactersArgumentsType,
): boolean {
    return findHiddenCharacters(input).length > 0;
}
