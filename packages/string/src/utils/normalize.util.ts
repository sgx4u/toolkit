/**
 * Cuts every run of combining marks to 30, the limit of the Unicode
 * stream-safe text format. No real letter has more.
 *
 * `String.prototype.normalize` takes quadratic time to sort a long run.
 *
 * @example
 * limitMarkRuns("a" + "\u0301".repeat(40)).length // 31
 */
export function limitMarkRuns(text: string): string {
    // Removed in pieces: one match over millions of marks overflows the stack.
    return text.replace(/(?<=\p{M}{30})\p{M}{1,1000}/gu, "");
}
