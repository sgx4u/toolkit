import { createSeededRandom } from "@sgx4u/number";

/** Vectors of small random numbers, the same for the same seed. */
export function randomVectors(
    seed: number,
    count: number,
    dimensions: number,
): number[][] {
    const random = createSeededRandom(seed);

    return Array.from({ length: count }, () =>
        Array.from({ length: dimensions }, () => random() * 2 - 1),
    );
}
