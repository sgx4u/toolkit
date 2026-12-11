/**
 * Each window copies its items, so with `partial` the result holds about
 * `length * min(size, length)` items. Counting them first, the same way
 * `createWindows` and `getWindowAggregates` walk the windows, lets a call
 * that would run out of memory throw instead.
 *
 * @param length - The array length.
 * @returns The number of items across all the windows.
 */
export function countWindowItems({
    length,
    size,
    step,
    partial,
}: {
    length: number;
    size: number;
    step: number;
    partial: boolean;
}): number {
    let itemCount = 0;
    for (let start = 0; start < length; start += step) {
        const windowLength = Math.min(size, length - start);
        if (windowLength < size && !partial) {
            break;
        }

        itemCount += windowLength;
    }

    return itemCount;
}
