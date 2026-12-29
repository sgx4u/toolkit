/** The letters git writes after a `\` for the bytes 7 to 13, in order. */
const controlLetters = "abtnvfr";

/** The byte the first of {@link controlLetters} stands for. */
const firstControlByte = 7;

/**
 * The path as git writes it: as it is, or in quotes with C escapes and the
 * UTF-8 bytes outside printable ASCII in octal.
 *
 * @example
 * quoteGitPath("a/é") // "\"a/\\303\\251\""
 */
export function quoteGitPath(path: string): string {
    if (!/[^ -~]|["\\]/u.test(path)) return path;
    const characters = Array.from(new TextEncoder().encode(path), (byte) => {
        const character = String.fromCharCode(byte);
        if (character === '"' || character === "\\") return `\\${character}`;
        if (byte >= 32 && byte < 127) return character;
        const letter = controlLetters[byte - firstControlByte];

        return `\\${letter ?? byte.toString(8).padStart(3, "0")}`;
    });

    return `"${characters.join("")}"`;
}

/**
 * Takes the quotes and escapes off a path that git quoted, and gives any other
 * path as it is. Octal escapes are bytes, read as UTF-8.
 *
 * @example
 * unquoteGitPath("\"a/\\303\\251\"") // "a/é"
 */
export function unquoteGitPath(path: string): string {
    if (!(path.startsWith('"') && path.endsWith('"'))) return path;

    return path.slice(1, -1).replace(/(?:\\[0-7]{1,3})+|\\[^]/gu, (escape) => {
        const character = escape.slice(1);
        if (/^[0-7]/u.test(character)) {
            const bytes = character
                .split("\\")
                .map((octal) => Number.parseInt(octal, 8));

            return new TextDecoder("utf-8", { ignoreBOM: true }).decode(
                Uint8Array.from(bytes),
            );
        }

        const index = controlLetters.indexOf(character);

        return index === -1
            ? character
            : String.fromCharCode(index + firstControlByte);
    });
}
