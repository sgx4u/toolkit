import { readItem } from "../utils/array.util.js";

/**
 * Flattens nested arrays until none remain.
 *
 * Only arrays are opened. A `Set`, a string, a typed array, or another
 * iterable stays as one item. The input is not mutated. An array that is
 * already an ancestor is not opened again, so a cycle does not loop. That
 * back-reference is omitted. A non-array returns `undefined`.
 *
 * @param array - The source array. Pass the array itself, not an arguments object.
 */
export function flattenDeep(array: readonly unknown[]): unknown[];
export function flattenDeep(
    array: null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function flattenDeep(array: object): unknown[] | undefined;
export function flattenDeep(array: unknown): unknown[] | undefined {
    if (!Array.isArray(array)) return undefined;

    return flattenUntilDone(array);
}

/**
 * Opens every nested array, using an explicit stack.
 *
 * @returns A new dense array with no nested arrays.
 */
function flattenUntilDone(array: readonly unknown[]): unknown[] {
    const result: unknown[] = [];
    const stack: Array<{ source: readonly unknown[]; index: number }> = [
        { source: array, index: 0 },
    ];
    const ancestors = new Set<readonly unknown[]>([array]);
    while (stack.length > 0) {
        const current = stack[stack.length - 1] as {
            source: readonly unknown[];
            index: number;
        };
        if (current.index >= current.source.length) {
            ancestors.delete(current.source);
            stack.pop();
            continue;
        }

        const item = readItem({ array: current.source, index: current.index });
        current.index += 1;
        if (Array.isArray(item)) {
            if (!ancestors.has(item)) {
                ancestors.add(item);
                stack.push({ source: item, index: 0 });
            }
            continue;
        }

        result.push(item);
    }

    return result;
}
