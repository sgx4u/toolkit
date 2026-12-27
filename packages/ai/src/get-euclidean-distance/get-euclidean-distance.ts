import { assertSameLength, getLength } from "../utils/vector.util.js";
import type { GetEuclideanDistanceArgumentsType } from "./get-euclidean-distance.type.js";

/**
 * Returns the straight-line distance between two vectors.
 *
 * `0` means the vectors are equal, and a larger number that they are further
 * apart. Very large components do not overflow. A zero vector is a point like
 * any other. The inputs are not mutated.
 *
 * @throws {@link RangeError} When the vectors have different lengths.
 * @example
 * getEuclideanDistance({ first: [0, 0], second: [3, 4] }) // 5
 * @see {@link getDotProduct} Compares the directions of unit vectors.
 */
export function getEuclideanDistance({
    first,
    second,
}: GetEuclideanDistanceArgumentsType): number {
    assertSameLength("getEuclideanDistance", first.length, second.length);

    const difference = new Float64Array(first.length);
    for (let index = 0; index < first.length; index += 1) {
        difference[index] = first[index]! - second[index]!;
    }

    return getLength(difference);
}
