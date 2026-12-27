import { removeDiacritics } from "@sgx4u/string";

/**
 * The ASCII letters of `text` in uppercase, in order.
 *
 * Accents are removed first, so `É` is read as `E`. Other characters are
 * left out.
 *
 * @example
 * readPhoneticLetters("Éric 2") // "ERIC"
 */
export function readPhoneticLetters(text: string): string {
    return removeDiacritics(text)
        .toUpperCase()
        .replace(/[^A-Z]+/gu, "");
}
