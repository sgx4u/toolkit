/**
 * Returns the flag emoji of an alpha-2 country code.
 *
 * The flag is the two regional indicator symbols of the two letters, in any
 * case, so no list of countries is loaded. Text that is not two ASCII letters
 * gives `undefined`. Two letters that are no country, such as "UK" for "GB",
 * give symbols that show as letters. Some systems, Windows among them, show
 * every flag as its two letters.
 *
 * @example
 * getCountryFlag("IN") // "🇮🇳"
 * getCountryFlag("gb") // "🇬🇧"
 * getCountryFlag("IND") // undefined
 * @see {@link getCountry} Gives the alpha-2 code of any code.
 */
export function getCountryFlag(code: string): string | undefined {
    if (!/^[a-z]{2}$/i.test(code)) return undefined;

    // 0x1F1E6 is the symbol for A.
    return String.fromCodePoint(
        ...[...code.toUpperCase()].map(
            (letter) => 0x1f1e6 + letter.charCodeAt(0) - 65,
        ),
    );
}
