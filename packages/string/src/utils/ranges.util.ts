/** Whether `codePoint` falls inside an inclusive range table. */
export function isInRanges(
    codePoint: number,
    ranges: readonly (readonly [number, number])[],
): boolean {
    let low = 0;
    let high = ranges.length - 1;
    while (low <= high) {
        const middle = Math.floor((low + high) / 2);
        const range = ranges[middle] as readonly [number, number];
        if (codePoint < range[0]) {
            high = middle - 1;
        } else if (codePoint > range[1]) {
            low = middle + 1;
        } else {
            return true;
        }
    }

    return false;
}
