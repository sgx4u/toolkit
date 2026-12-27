/**
 * The form two characters share when a `RegExp` with the `i` flag and no
 * `u` flag takes them as the same: the upper case, unless that is longer
 * than one code unit or turns a character past ASCII into an ASCII one.
 *
 * @example
 * foldCase("ς") === foldCase("σ") // true
 */
export function foldCase(character: string): string {
    const upper = character.toUpperCase();
    if (upper.length !== 1) return character;
    const isIntoAscii =
        character.charCodeAt(0) >= 128 && upper.charCodeAt(0) < 128;

    return isIntoAscii ? character : upper;
}
