import type { HiddenCharacterType } from "../types/hidden-character.type.js";

/**
 * Writes `text` with each found character swapped for what `write` returns.
 *
 * Where nothing is written, two halves of a surrogate pair could meet and
 * become a new hidden character, so U+FFFD goes between them.
 */
export function replaceHidden(
    text: string,
    found: HiddenCharacterType[],
    write: (character: HiddenCharacterType) => string,
): string {
    let result = "";
    let last = "";
    let end = 0;
    const add = (part: string): void => {
        if (part === "") return;
        const isPair =
            /^[\uDC00-\uDFFF]/.test(part) && /[\uD800-\uDBFF]/.test(last);
        result += isPair ? `\uFFFD${part}` : part;
        // Read from the part: a text that still grows is slow to look into.
        last = part.at(-1)!;
    };
    for (const character of found) {
        add(text.slice(end, character.index));
        add(write(character));
        end = character.index + character.length;
    }

    add(text.slice(end));

    return result;
}
