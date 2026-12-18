import { assertInteger } from "./number.util.js";

/**
 * Turns an index into a position in an array of `length` items.
 *
 * A negative index counts from the end, as `Array.prototype.at` does.
 *
 * @returns The position, or `undefined` when the index is outside the array.
 * @throws {@link RangeError} When `index` is not an integer.
 */
export function resolveIndex({
    functionName,
    name,
    index,
    length,
}: {
    functionName: string;
    name: string;
    index: number;
    length: number;
}): number | undefined {
    assertInteger({ functionName, name, value: index });
    const position = index < 0 ? length + index : index;

    return position >= 0 && position < length ? position : undefined;
}
