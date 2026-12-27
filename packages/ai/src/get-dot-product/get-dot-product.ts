import { assertSameLength } from "../utils/vector.util.js";
import type { GetDotProductArgumentsType } from "./get-dot-product.type.js";

/**
 * Returns the dot product of two vectors.
 *
 * The products of the numbers at each position are added up. For vectors of
 * length 1, which most embedding models return, it is the cosine similarity.
 * A zero vector or two empty vectors give `0`. The inputs are not mutated.
 *
 * @throws {@link RangeError} When the vectors have different lengths.
 * @example
 * getDotProduct({ first: [1, 2], second: [3, 4] }) // 11
 * @see {@link normalizeVector} Scales a vector to length 1.
 * @see {@link getEuclideanDistance} Measures how far apart two vectors are.
 */
export function getDotProduct({
    first,
    second,
}: GetDotProductArgumentsType): number {
    assertSameLength("getDotProduct", first.length, second.length);

    let dot = 0;
    for (let index = 0; index < first.length; index += 1) {
        dot += first[index]! * second[index]!;
    }

    return dot;
}
