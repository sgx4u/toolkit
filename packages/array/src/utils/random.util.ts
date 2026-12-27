import { createSeededRandom } from "@sgx4u/number";

/**
 * Picks the random source for one shuffle or sample.
 *
 * A `seed` wins over `random`. Without a seed, `random` is used, and without
 * that, `Math.random`. A supplied `random` must return numbers in `[0, 1)`.
 */
export function resolveRandom({
    random,
    seed,
}: {
    random?: (() => number) | undefined;
    seed?: number | undefined;
}): () => number {
    if (seed === undefined) return random ?? Math.random;

    return createSeededRandom(seed);
}

/** An integer from `0` up to, but not including, `upperExclusive`. */
export function randomIndexBelow({
    random,
    upperExclusive,
}: {
    random: () => number;
    upperExclusive: number;
}): number {
    return Math.floor(random() * upperExclusive);
}
