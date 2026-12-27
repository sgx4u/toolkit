/** The capitals that Excel takes as two letters in a sheet name. */
const twoLetters: Readonly<Record<string, string>> = {
    Æ: "AE",
    Œ: "OE",
    Þ: "TH",
    Ǆ: "DŽ",
    Ǉ: "LJ",
    Ǌ: "NJ",
    Ǳ: "DZ",
    Ĳ: "IJ",
    ȸ: "DB",
    ȹ: "QP",
    ẞ: "SS",
};

/**
 * A sheet name in one form for all that Excel takes as the same name. Excel
 * passes over invisible characters, the zero width space excepted.
 */
export function toNameKey(name: string): string {
    return name
        .replace(/(?!\u200B)\p{Default_Ignorable_Code_Point}/gu, "")
        .normalize("NFC")
        .toUpperCase()
        .replace(/[ÆŒÞǄǇǊǱĲȸȹẞ]/g, (letter) => twoLetters[letter] ?? letter);
}
