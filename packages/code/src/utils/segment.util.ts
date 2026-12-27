/**
 * Splits `text` into the words or graphemes of `segmenter`. Every character
 * is in one segment.
 *
 * @example
 * splitSegments("a b", new Intl.Segmenter("en", { granularity: "word" })) // ["a", " ", "b"]
 */
export function splitSegments(
    text: string,
    segmenter: Intl.Segmenter,
): string[] {
    return Array.from(segmenter.segment(text), ({ segment }) => segment);
}
