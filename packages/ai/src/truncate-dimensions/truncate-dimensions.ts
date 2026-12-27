import { normalizeVector } from "../normalize-vector/normalize-vector.js";
import type { TruncateDimensionsArgumentsType } from "./truncate-dimensions.type.js";

/**
 * Keeps the first numbers of a vector and scales the result to length 1 again.
 *
 * It is for models made to be shortened this way, often named Matryoshka
 * models; with another model the shorter vector loses its meaning. Cutting
 * without scaling would make dot products too small. A part that is all zeros
 * stays zeros. The result is a new number array.
 *
 * @throws {@link RangeError} When `dimensions` is not a positive integer of at most the length of `vector`.
 * @example
 * truncateDimensions({ vector: [3, 4, 12], dimensions: 2 }) // [0.6, 0.8]
 * @see {@link normalizeVector} Scales a whole vector.
 */
export function truncateDimensions({
    vector,
    dimensions,
}: TruncateDimensionsArgumentsType): number[] {
    const isKept =
        Number.isInteger(dimensions) &&
        dimensions >= 1 &&
        dimensions <= vector.length;
    if (!isKept) {
        throw new RangeError(
            `truncateDimensions: dimensions must be a positive integer of at most ${vector.length}, received ${dimensions}`,
        );
    }

    const kept = Array.from(
        { length: dimensions },
        (_, index) => vector[index]!,
    );

    return normalizeVector(kept);
}
