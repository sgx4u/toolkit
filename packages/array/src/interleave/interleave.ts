/**
 * Reads arrays in round-robin order and returns a new array.
 *
 * It takes the first item of each array, then the second item of each, and so
 * on, in the order the arrays are listed. An array that has run out is skipped,
 * so unequal lengths are fine. An empty list, or a list of empty arrays, gives
 * `[]`. The arrays can hold different item types, and the result is typed as
 * the union. The inputs are not mutated.
 *
 * @example
 * interleave([[1, 2, 3], [4], [5, 6]]) // [1, 4, 5, 2, 6, 3]
 * interleave([[], [1, 2]]) // [1, 2]
 * @see {@link zip} Groups the items at each index into rows instead of one flat list.
 */
export function interleave<Arrays extends readonly (readonly unknown[])[]>(
    arrays: Arrays,
): Arrays[number][number][] {
    const result: Arrays[number][number][] = [];
    // Arrays that run out leave the list, so the work follows the item count.
    let active = arrays.filter((array) => array.length > 0);
    for (let index = 0; active.length > 0; index += 1) {
        for (const array of active) {
            result.push(array[index]);
        }

        active = active.filter((array) => array.length > index + 1);
    }

    return result;
}
