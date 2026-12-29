import type { VectorType } from "../types/vector.type.js";

// Below this a sum of squares loses digits, so the slow path scales first.
const smallestSafeSum = 1e-200;

// Rounding, also to 32-bit floats, leaves a similarity this far below 1.
const similarityRounding = 1e-7;

/**
 * Throws when two vectors have different lengths.
 *
 * @throws {@link RangeError} When they do.
 */
export function assertSameLength(
    functionName: string,
    first: number,
    second: number,
): void {
    if (first === second) return;

    throw new RangeError(
        `${functionName}: vectors must have the same length, received ${first} and ${second}`,
    );
}

/**
 * Throws when a number worked out from a vector is not finite, which means
 * the vector holds `NaN` or `Infinity`.
 *
 * @throws {@link RangeError} When it is not.
 */
export function assertFiniteResult(functionName: string, value: number): void {
    if (Number.isFinite(value)) return;

    throw new RangeError(
        `${functionName}: vector must hold finite numbers, received ${value}`,
    );
}

/** The length of a vector, without overflow for very large components. */
export function getLength(vector: VectorType): number {
    let sum = 0;
    for (let index = 0; index < vector.length; index += 1) {
        sum += vector[index]! * vector[index]!;
    }

    if (sum > smallestSafeSum && sum < Number.POSITIVE_INFINITY) {
        return Math.sqrt(sum);
    }

    let largest = 0;
    for (let index = 0; index < vector.length; index += 1) {
        largest = Math.max(largest, Math.abs(vector[index]!));
    }

    if (largest === 0 || !Number.isFinite(largest)) return largest;

    let scaled = 0;
    for (let index = 0; index < vector.length; index += 1) {
        scaled += (vector[index]! / largest) ** 2;
    }

    return largest * Math.sqrt(scaled);
}

/**
 * A copy of a vector scaled to length 1, written into `unit` when one of the
 * same length is given. A zero vector stays all zeros.
 *
 * @throws {@link RangeError} When the vector holds `NaN` or `Infinity`.
 */
export function toUnitVector(
    functionName: string,
    vector: VectorType,
    unit: Float64Array = new Float64Array(vector.length),
): Float64Array {
    const length = getLength(vector);
    assertFiniteResult(functionName, length);
    if (length === 0) return unit;
    for (let index = 0; index < vector.length; index += 1) {
        unit[index] = vector[index]! / length;
    }

    return unit;
}

/**
 * The unit vector of every item, all of one length.
 *
 * @throws {@link RangeError} When the lengths differ or a vector holds `NaN` or `Infinity`.
 */
export function toUnitVectors<Item>({
    functionName,
    items,
    getVector,
}: {
    functionName: string;
    items: readonly Item[];
    getVector: (item: Item) => VectorType;
}): Float64Array[] {
    if (items.length === 0) return [];
    const vectors = items.map((item) => getVector(item));
    const size = vectors[0]!.length;
    // One block of memory: comparing every pair reads it far faster than
    // separate arrays.
    const block = new Float64Array(size * vectors.length);

    return vectors.map((vector, at) => {
        assertSameLength(functionName, size, vector.length);
        const unit = block.subarray(at * size, (at + 1) * size);

        return toUnitVector(functionName, vector, unit);
    });
}

/**
 * The cosine similarity of two unit vectors of one length: their dot product as
 * {@link toSimilarity} gives it.
 */
export function getUnitSimilarity(
    first: VectorType,
    second: VectorType,
): number {
    return toSimilarity(getUnitDot(first, second));
}

/**
 * The dot product of two vectors of one length, with no rounding rule: enough
 * to rank, not to compare with a minimum.
 */
export function getUnitDot(first: VectorType, second: VectorType): number {
    // Four sums at once: every pair of a list is compared, and one running
    // sum makes each step wait for the one before it.
    let one = 0;
    let two = 0;
    let three = 0;
    let four = 0;
    let index = 0;
    for (; index + 3 < first.length; index += 4) {
        one += first[index]! * second[index]!;
        two += first[index + 1]! * second[index + 1]!;
        three += first[index + 2]! * second[index + 2]!;
        four += first[index + 3]! * second[index + 3]!;
    }
    for (; index < first.length; index += 1) {
        one += first[index]! * second[index]!;
    }

    return one + two + (three + four);
}

/**
 * The cosine similarity of a unit vector and any vector of the same length,
 * in one pass with no copy. A zero vector gives 0, and a vector with `NaN` or
 * `Infinity` is an error.
 *
 * @throws {@link RangeError} When the vector holds `NaN` or `Infinity`.
 */
export function getSimilarityToUnit(
    functionName: string,
    unit: Float64Array,
    vector: VectorType,
): number {
    let dot = 0;
    let sum = 0;
    for (let index = 0; index < unit.length; index += 1) {
        const value = vector[index]!;
        dot += unit[index]! * value;
        sum += value * value;
    }

    // Zero, huge, tiny and broken vectors take the careful path.
    if (!(sum > smallestSafeSum && sum < Number.POSITIVE_INFINITY)) {
        return getUnitSimilarity(unit, toUnitVector(functionName, vector));
    }

    return toSimilarity(dot / Math.sqrt(sum));
}

/**
 * A worked-out cosine similarity kept from -1 through 1, where one within
 * rounding of 1 is exactly 1, so that equal vectors reach a minimum of 1.
 */
function toSimilarity(value: number): number {
    if (value > 1 - similarityRounding) return 1;

    return Math.max(-1, value);
}
