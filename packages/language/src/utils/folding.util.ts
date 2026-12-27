/**
 * The form text is compared in: composed (NFC), so an accent typed as a
 * separate mark is the same letter, and with a straight apostrophe for `’`.
 *
 * Only a comparison uses it. The result can differ in length, so offsets and
 * words shown to the caller come from the text as written.
 *
 * @example
 * foldText("banana’s") // "banana's"
 * foldText("cafe\u0301") === "caf\u00e9" // true
 */
export function foldText(text: string): string {
    return normalizeText(text, "NFC").replaceAll("’", "'");
}

/**
 * `text` in the Unicode normal form `form`, with every run of combining marks
 * cut to 30, the limit of the Unicode stream-safe text format. No real letter
 * has more, and `normalize` takes quadratic time to sort a long run.
 *
 * @example
 * normalizeText("caf\u00e9", "NFD") // "cafe\u0301"
 */
export function normalizeText(text: string, form: "NFC" | "NFD"): string {
    return (
        text
            // Cut in pieces: one match over millions of marks overflows the stack.
            .replace(/(?<=\p{M}{30})\p{M}{1,1000}/gu, "")
            .normalize(form)
    );
}
