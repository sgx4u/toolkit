import { assertWeights } from "../utils/assert.util.js";
import { assertSameLength } from "../utils/vector.util.js";
import type { GetMeanVectorArgumentsType } from "./get-mean-vector.type.js";

/**
 * Returns the average of a list of vectors, such as one vector for a document
 * from the vectors of its chunks.
 *
 * Each number of the result is the weighted mean of the numbers at that
 * position. The mean of unit vectors is shorter than 1; pass it to
 * {@link normalizeVector} when you need length 1. An empty list has no mean
 * and gives `undefined`. The inputs are not mutated.
 *
 * @throws {@link RangeError} When the vectors have different lengths, or `weights` is not one finite number of at least 0 for each vector with a sum above 0.
 * @example
 * getMeanVector({ vectors: [[1, 0], [0, 1]] }) // [0.5, 0.5]
 * getMeanVector({ vectors: [[1, 0], [0, 1]], weights: [3, 1] })
 * // [0.75, 0.25]
 * @see {@link normalizeVector} Scales the result to length 1.
 */
export function getMeanVector({
    vectors,
    weights,
}: GetMeanVectorArgumentsType): number[] | undefined {
    if (vectors.length === 0) return undefined;
    const total =
        weights === undefined
            ? vectors.length
            : assertWeights({
                  functionName: "getMeanVector",
                  weights,
                  length: vectors.length,
              });

    const mean = new Array<number>(vectors[0]!.length).fill(0);
    for (let row = 0; row < vectors.length; row += 1) {
        const vector = vectors[row]!;
        assertSameLength("getMeanVector", mean.length, vector.length);
        const weight = weights === undefined ? 1 : weights[row]!;
        for (let index = 0; index < mean.length; index += 1) {
            mean[index]! += vector[index]! * weight;
        }
    }

    return mean.map((sum) => sum / total);
}
