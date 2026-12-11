/**
 * Copies `array` into a new dense array.
 *
 * Holes become `undefined` elements. The input is not mutated.
 */
export function copyArray<Item>(array: readonly Item[]): Item[] {
    return Array.from(array);
}

/**
 * Copies items from `start` inclusive to `end` exclusive.
 *
 * A hole is copied as `undefined`. `end` may be less than `start`; that
 * range is empty.
 *
 * @param array - The source array. It is not mutated.
 * @returns A new array.
 */
export function copyRange<Item>({
    array,
    start,
    end,
}: {
    array: readonly Item[];
    start: number;
    end: number;
}): Item[] {
    const result: Item[] = [];
    for (let index = start; index < end; index += 1) {
        result.push(readItem({ array, index }));
    }

    return result;
}

/** Reads one element, treating a hole as `undefined`. */
export function readItem<Item>({
    array,
    index,
}: {
    array: readonly Item[];
    index: number;
}): Item {
    return array[index] as Item;
}

/**
 * Whether `value` is a typed array.
 *
 * `DataView` is an `ArrayBuffer` view and is not a typed array. The
 * `DataView` check uses the brand string so a view from another realm is
 * still excluded.
 */
export function isTypedArrayValue(value: unknown): boolean {
    return (
        ArrayBuffer.isView(value) &&
        Object.prototype.toString.call(value) !== "[object DataView]"
    );
}

const maximumArrayLength = Number.MAX_SAFE_INTEGER;

/**
 * Whether `value` has an array-like length.
 *
 * A length is valid when it is an integer from `0` through `2^53 - 1`.
 * Functions are excluded even when they have a `length`. `null` is
 * excluded. Strings are array-like.
 */
export function isArrayLikeValue(value: unknown): value is ArrayLike<unknown> {
    if (value === null || value === undefined || typeof value === "function") {
        return false;
    }

    const length = (value as { length?: unknown }).length;

    return (
        typeof length === "number" &&
        Number.isInteger(length) &&
        length >= 0 &&
        length <= maximumArrayLength
    );
}

/**
 * Whether `value` can be iterated.
 *
 * @returns `true` when `value` has a `Symbol.iterator` function.
 */
export function isIterableValue(value: unknown): value is Iterable<unknown> {
    if (value === null || value === undefined || typeof value !== "object") {
        return false;
    }

    return (
        typeof (value as { [Symbol.iterator]?: unknown })[Symbol.iterator] ===
        "function"
    );
}

/**
 * Resolves an element index.
 *
 * A negative index counts from the end. A non-integer, or an index outside
 * the array, returns `undefined`.
 */
export function resolveIndex({
    index,
    length,
}: {
    index: number;
    length: number;
}): number | undefined {
    if (!Number.isInteger(index)) return undefined;

    // `+ 0` turns an index of `-0` into `0`.
    const resolvedIndex = index < 0 ? length + index : index + 0;
    if (resolvedIndex < 0 || resolvedIndex >= length) return undefined;

    return resolvedIndex;
}

/**
 * Resolves an insertion index.
 *
 * `length` is valid and means append. A negative index counts from the end.
 * A non-integer, or an index outside `0..length`, returns `undefined`.
 */
export function resolveInsertIndex({
    index,
    length,
}: {
    index: number;
    length: number;
}): number | undefined {
    if (!Number.isInteger(index)) return undefined;

    // `+ 0` turns an index of `-0` into `0`.
    const resolvedIndex = index < 0 ? length + index : index + 0;
    if (resolvedIndex < 0 || resolvedIndex > length) return undefined;

    return resolvedIndex;
}
