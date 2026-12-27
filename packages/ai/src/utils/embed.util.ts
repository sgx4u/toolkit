import type { VectorType } from "../types/vector.type.js";
import { assertSameLength } from "./vector.util.js";

/**
 * Throws when `embed` did not give one vector for each text.
 *
 * @throws {@link RangeError} When the numbers differ.
 */
export function assertVectorCount(
    functionName: string,
    vectors: readonly unknown[],
    texts: readonly string[],
): void {
    if (vectors.length === texts.length) return;

    throw new RangeError(
        `${functionName}: embed must return one vector for each text, received ${vectors.length} for ${texts.length}`,
    );
}

/**
 * Throws when vectors have different lengths, or another length than the one
 * asked for.
 *
 * @throws {@link RangeError} When they do.
 */
export function assertOneLength(
    functionName: string,
    vectors: readonly VectorType[],
    length: number = vectors[0]?.length ?? 0,
): void {
    for (const vector of vectors) {
        assertSameLength(functionName, length, vector.length);
    }
}
