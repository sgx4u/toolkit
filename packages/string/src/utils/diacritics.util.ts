/**
 * Letters whose NFD form does not split into a base letter plus marks.
 *
 * The values are the ASCII spellings this package uses. Upper and lower
 * case are both listed so a later case step can still run.
 */
const latinLetterMap: Readonly<Record<string, string>> = {
    ß: "ss",
    ẞ: "SS",
    Æ: "AE",
    æ: "ae",
    Ø: "O",
    ø: "o",
    Ð: "D",
    ð: "d",
    Þ: "TH",
    þ: "th",
    Ł: "L",
    ł: "l",
    Œ: "OE",
    œ: "oe",
    Đ: "D",
    đ: "d",
    Ħ: "H",
    ħ: "h",
    Ŧ: "T",
    ŧ: "t",
    Ŋ: "NG",
    ŋ: "ng",
    ı: "i",
};

/**
 * A Latin letter that has marks or is not plain ASCII, or some marks. The marks
 * are taken in parts, because one match of millions overflows the call stack.
 */
const letterOrMarksExpression =
    /[A-Za-z](?=[\u0300-\u036f\u1dc0-\u1dff\ufe20-\ufe2f\u1ab0-\u1aff])|(?![A-Za-z])\p{Script=Latin}|[\u0300-\u036f\u1dc0-\u1dff\ufe20-\ufe2f\u1ab0-\u1aff]{1,1000}/gu;

/**
 * Removes the diacritics of Latin letters and maps a few of them to ASCII.
 *
 * Diacritics are removed first, so `Å` becomes `A` and `ǿ` becomes `ø`.
 * Then the letters that have no marks to remove are mapped: `ø` becomes `o`
 * and sharp s becomes `ss`. Other scripts stay exactly as they are.
 *
 * @example
 * stripDiacritics("Éric") // "Eric"
 */
export function stripDiacritics(text: string): string {
    // Where the last letter and the marks read so far on it end.
    let end = -1;

    return text.replace(letterOrMarksExpression, (part, offset: number) => {
        const isMarks =
            /^[\u0300-\u036f\u1dc0-\u1dff\ufe20-\ufe2f\u1ab0-\u1aff]/.test(
                part,
            );
        // Marks on a letter of another script stay.
        if (isMarks && offset !== end) return part;

        end = offset + part.length;
        if (isMarks) return "";

        const base = Array.from(part.normalize("NFD"))[0] as string;

        return latinLetterMap[base] ?? base;
    });
}
