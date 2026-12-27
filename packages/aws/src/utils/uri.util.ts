/**
 * Encodes every byte of a text except `A-Z a-z 0-9 - . _ ~`, with uppercase
 * hexadecimal, as Signature Version 4 asks. The text must be well-formed.
 */
export function encodeUriText(text: string): string {
    return encodeURIComponent(text).replace(
        /[!'()*]/g,
        (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
    );
}
