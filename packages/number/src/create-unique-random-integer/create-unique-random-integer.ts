import type { CreateUniqueRandomIntegerArgumentsType } from "./create-unique-random-integer.type.js";
import { countIntegers } from "../utils/span.util.js";

/**
 * Returns a function that draws every integer of a range once, in random order,
 * and then starts again.
 *
 * It shuffles as it goes and remembers only what it has drawn, so a huge range
 * costs nothing up front. Each draw from it takes memory.
 *
 * Bounds that are not safe integers, a `lower` above `upper`, or a range of
 * more than `Number.MAX_SAFE_INTEGER` integers give `undefined` in place of the
 * function.
 *
 * @throws {@link RangeError} From a draw past some 16 million of them, when the
 * `Map` that remembers them is full.
 * @example
 * createUniqueRandomInteger({ lower: 1, upper: 3, random: () => 0 })?.() // 1
 * createUniqueRandomInteger({ lower: 3, upper: 1 }) // undefined
 * @see {@link randomInteger} Allows repeats.
 */
export function createUniqueRandomInteger({
    lower,
    upper,
    random = Math.random,
}: CreateUniqueRandomIntegerArgumentsType): (() => number) | undefined {
    const span = countIntegers(lower, upper);
    if (span === undefined) return undefined;

    // A lazy Fisher-Yates shuffle: only the places that moved are stored, and
    // none is left when the range is used up.
    const moved = new Map<number, number>();
    let left = span;

    return () => {
        if (left === 0) left = span;
        const index = Math.floor(random() * left);
        const drawn = moved.get(index) ?? index;
        left -= 1;
        moved.set(index, moved.get(left) ?? left);
        moved.delete(left);

        return lower + drawn;
    };
}
