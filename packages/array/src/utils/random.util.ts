const uint32Range = 4_294_967_296;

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

/**
 * A deterministic generator (mulberry32) for one seed: the same seed gives the
 * same numbers in `[0, 1)` on every run and machine.
 *
 * Both 32-bit halves of the seed's double feed the first state, so fractions
 * and nearby seeds such as `1` and `2` start far apart.
 *
 * @decision A seed gives the same sequence in every version, so this generator must not change, because a stored seed must replay the same shuffle or sample.
 */
function createSeededRandom(seed: number): () => number {
    const view = new DataView(new ArrayBuffer(8));
    view.setFloat64(0, seed);
    let state = mixBits(mixBits(view.getUint32(0)) ^ view.getUint32(4));

    return () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let value = Math.imul(state ^ (state >>> 15), state | 1);
        value ^= value + Math.imul(value ^ (value >>> 7), value | 61);

        return ((value ^ (value >>> 14)) >>> 0) / uint32Range;
    };
}

/** The murmur3 32-bit finalizer: every input bit changes half the output. */
function mixBits(input: number): number {
    let value = input >>> 0;
    value = Math.imul(value ^ (value >>> 16), 0x85eb_ca6b);
    value = Math.imul(value ^ (value >>> 13), 0xc2b2_ae35);

    return (value ^ (value >>> 16)) >>> 0;
}
