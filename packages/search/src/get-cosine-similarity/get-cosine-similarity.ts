import type { GetCosineSimilarityArgumentsType } from "./get-cosine-similarity.type.js";

/** The smallest number that keeps all its digits. */
const smallestNormalNumber = 2 ** -1022;

/**
 * Returns the cosine similarity of two vectors, for comparing embeddings.
 *
 * The result is between `-1` and `1`, clamped to that range against rounding.
 * An empty vector, vectors of different lengths, a vector of all zeros, or a
 * `NaN` or infinite component has no similarity and gives `undefined`. So do
 * two vectors so long or so short that the product of their squared lengths is
 * past what a number holds, as for components near `1e100` or `1e-100` in
 * both.
 * The work is linear in the length. The inputs are not mutated.
 *
 * @returns A number from `-1` through `1`, or `undefined` when there is no
 * similarity.
 * @example
 * getCosineSimilarity({ first: [1, 0], second: [1, 0] }) // 1
 * getCosineSimilarity({ first: [1, 0], second: [0, 1] }) // 0
 * getCosineSimilarity({ first: [1, 0], second: [-1, 0] }) // -1
 * getCosineSimilarity({ first: [], second: [] }) // undefined
 */
export function getCosineSimilarity({
    first,
    second,
}: GetCosineSimilarityArgumentsType): number | undefined {
    if (first.length !== second.length) return undefined;

    let dotProduct = 0;
    let squaredFirst = 0;
    let squaredSecond = 0;
    for (let index = 0; index < first.length; index += 1) {
        const left = first[index] as number;
        const right = second[index] as number;
        dotProduct += left * right;
        squaredFirst += left * left;
        squaredSecond += right * right;
    }

    // `0` for an empty or zero vector, and `NaN` or infinite for a component
    // that is.
    const product = squaredFirst * squaredSecond;
    if (!(product >= smallestNormalNumber && product < Infinity)) {
        return undefined;
    }

    return Math.min(1, Math.max(-1, dotProduct / Math.sqrt(product)));
}
