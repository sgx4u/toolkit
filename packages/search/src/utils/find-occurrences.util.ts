/**
 * Lists every place of `needle` in `text`, places that overlap too, in time
 * that grows with the two lengths added, not multiplied. `needle` is not
 * empty.
 *
 * @example
 * [...findOccurrences("aaa", "aa")] // [0, 1]
 */
export function* findOccurrences(
    text: string,
    needle: string,
): Generator<number, void> {
    // The longest start of `needle` that also ends each of its starts.
    const borders = new Int32Array(needle.length);
    for (let index = 1, length = 0; index < needle.length; index += 1) {
        while (length > 0 && needle[index] !== needle[length]) {
            length = borders[length - 1] as number;
        }

        if (needle[index] === needle[length]) length += 1;
        borders[index] = length;
    }

    for (let index = 0, length = 0; index < text.length; index += 1) {
        while (length > 0 && text[index] !== needle[length]) {
            length = borders[length - 1] as number;
        }

        if (text[index] === needle[length]) length += 1;
        if (length === needle.length) {
            yield index - length + 1;
            length = borders[length - 1] as number;
        }
    }
}
