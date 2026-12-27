import { splitIntoUnits } from "./units.util.js";

/**
 * Trims matching graphemes from the chosen ends.
 *
 * `characters` is the graphemes to remove, or `undefined` for Unicode
 * whitespace.
 */
export function trimUnits(
    text: string,
    characters: string | undefined,
    trimAtStart: boolean,
    trimAtEnd: boolean,
): string {
    const graphemes = splitIntoUnits(text);
    const charactersToTrim =
        characters === undefined
            ? undefined
            : new Set(splitIntoUnits(characters));
    let start = 0;
    let end = graphemes.length;
    if (trimAtStart) {
        while (
            start < end &&
            isTrimGrapheme(graphemes[start] as string, charactersToTrim)
        ) {
            start += 1;
        }
    }

    if (trimAtEnd) {
        while (
            end > start &&
            isTrimGrapheme(graphemes[end - 1] as string, charactersToTrim)
        ) {
            end -= 1;
        }
    }

    return graphemes.slice(start, end).join("");
}

/**
 * Whether `grapheme` should be trimmed.
 *
 * `charactersToTrim` is the graphemes to remove, or `undefined` for
 * whitespace.
 */
function isTrimGrapheme(
    grapheme: string,
    charactersToTrim: ReadonlySet<string> | undefined,
): boolean {
    if (charactersToTrim === undefined) {
        return /^\p{White_Space}+$/u.test(grapheme);
    }

    return charactersToTrim.has(grapheme);
}
