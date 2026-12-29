/**
 * Every index from `from` on where `pattern`, which is not empty, starts in
 * `sequence`, also where two matches overlap, at most `limit` of them. The
 * items are the characters of a string or the lines of a list. This is the
 * Knuth-Morris-Pratt search, whose time stays linear on repetitive input, where
 * repeated `indexOf` calls do not.
 *
 * @example
 * findMatches("aaa", "aa") // [0, 1]
 */
export function findMatches(
    sequence: ArrayLike<string>,
    pattern: ArrayLike<string>,
    from: number = 0,
    limit: number = Number.POSITIVE_INFINITY,
): number[] {
    // For each prefix of the pattern, the length of its longest proper prefix
    // that is also its suffix.
    const borders = [0];
    let length = 0;
    for (let index = 1; index < pattern.length; index += 1) {
        length = extendMatch(pattern, borders, length, pattern[index]);
        borders.push(length);
    }

    const starts: number[] = [];
    length = 0;
    for (
        let index = from;
        index < sequence.length && starts.length < limit;
        index += 1
    ) {
        length = extendMatch(pattern, borders, length, sequence[index]);
        if (length === pattern.length) {
            starts.push(index - length + 1);
            length = borders[length - 1] as number;
        }
    }

    return starts;
}

/** How much of `pattern` is matched after `item` follows `length` matched items. */
function extendMatch(
    pattern: ArrayLike<string>,
    borders: readonly number[],
    length: number,
    item: string | undefined,
): number {
    let matched = length;
    while (matched > 0 && pattern[matched] !== item) {
        matched = borders[matched - 1] as number;
    }

    return pattern[matched] === item ? matched + 1 : matched;
}
