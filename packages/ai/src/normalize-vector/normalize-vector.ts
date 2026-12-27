import type { VectorType } from "../types/vector.type.js";
import { getLength } from "../utils/vector.util.js";

/**
 * Returns a vector scaled to length 1.
 *
 * The direction stays the same, so cosine similarity is unchanged and the dot
 * product of two results equals it. A zero vector has no direction and comes
 * back as zeros. A vector that holds `NaN` gives all `NaN`; one that holds
 * `Infinity` gives `NaN` at the infinite positions and `0` elsewhere. The
 * result is a new number array; the input is not mutated.
 *
 * @example
 * normalizeVector([3, 4]) // [0.6, 0.8]
 * normalizeVector([0, 0]) // [0, 0]
 * @see {@link getDotProduct} Compares vectors of length 1.
 * @see {@link truncateDimensions} Shortens a vector and normalizes it again.
 */
export function normalizeVector(vector: VectorType): number[] {
    const length = getLength(vector);

    return Array.from(vector, (value) => (length === 0 ? 0 : value / length));
}
