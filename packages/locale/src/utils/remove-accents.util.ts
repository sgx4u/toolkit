/**
 * The text in its NFKD form without its combining marks, so that "Côte" is
 * "Cote" and a full-width letter is a plain one.
 */
export function removeAccents(text: string): string {
    // `normalize` takes time with the square of a long run of marks, so those
    // written as characters of their own go before it.
    return text
        .replace(/\p{M}+/gu, "")
        .normalize("NFKD")
        .replace(/\p{M}+/gu, "");
}
