import type { RandomIntegerArgumentsType } from "./random-integer.type.js";
import { countIntegers } from "../utils/span.util.js";

/**
 * Returns a random integer from `lower` to `upper`, both included.
 *
 * Every integer is equally likely when the range is small next to the number of
 * values `random` can give. On a very wide range, in the billions for a seeded
 * source and near `Number.MAX_SAFE_INTEGER` for the others, some integers come
 * out more often than others. Bounds that are not safe integers, a `lower`
 * above `upper`, or a range of more than `Number.MAX_SAFE_INTEGER` integers
 * give `undefined`. `Math.random` is not for secrets: pass
 * {@link getSecureRandom} for those.
 *
 * @example
 * randomInteger({ lower: 1, upper: 6, random: () => 0 }) // 1
 * randomInteger({ lower: 1, upper: 6, random: () => 0.99 }) // 6
 * randomInteger({ lower: 6, upper: 1 }) // undefined
 * @see {@link randomNumber} Returns a fraction.
 * @see {@link createUniqueRandomInteger} Draws without repeats.
 */
export function randomInteger({
    lower,
    upper,
    random = Math.random,
}: RandomIntegerArgumentsType): number | undefined {
    const span = countIntegers(lower, upper);

    return span === undefined ? undefined : lower + Math.floor(random() * span);
}
