/**
 * Text with each control character (U+0000 to U+001F, U+007F to U+009F) written
 * as an escape, so an id cannot add a line or a terminal sequence to the log.
 */
export function escapeControls(text: string): string {
    return text.replaceAll(/\p{Cc}/gu, (character) => {
        const code = character.codePointAt(0) ?? 0;

        return code < 0x20
            ? JSON.stringify(character).slice(1, -1)
            : `\\u${code.toString(16).padStart(4, "0")}`;
    });
}
