/**
 * Returns a random source that repeats the same sequence for the same seed.
 *
 * The result works wherever a `random` option is taken. It is the mulberry32
 * generator: quick and even, for tests, games and demos, never for secrets. A
 * number and the text of that number are the same seed, and near seeds such as
 * `1` and `2` start far apart.
 *
 * @decision A seed gives the same sequence in every version, so this generator must not change, because a stored seed must replay the same shuffle or sample.
 * @example
 * createSeededRandom("level-1")() === createSeededRandom("level-1")() // true
 * createSeededRandom(1)() // 0.9588774354197085
 * @see {@link getSecureRandom} The source that cannot be predicted.
 */
export function createSeededRandom(seed: number | string): () => number {
    let state = hashSeed(seed);

    return () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let mixed = state;
        mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
        mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);

        return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
    };
}

/** The first state of a seed: 32 bits that change with every part of it. */
function hashSeed(seed: number | string): number {
    const value = Number(seed);
    if (typeof seed === "string" && String(value) !== seed) {
        return hashText(seed);
    }

    // Both halves of the number count, so fractions give other states too.
    const view = new DataView(new ArrayBuffer(8));
    view.setFloat64(0, value);

    return mixBits(mixBits(view.getUint32(0)) ^ view.getUint32(4));
}

/** A 32-bit FNV-1a hash of the seed text. */
function hashText(text: string): number {
    let hash = 0x811c9dc5;
    for (let index = 0; index < text.length; index += 1) {
        hash = Math.imul(hash ^ text.charCodeAt(index), 0x01000193);
    }

    return hash >>> 0;
}

/** The murmur3 32-bit finalizer: every input bit changes half the output. */
function mixBits(input: number): number {
    let value = input >>> 0;
    value = Math.imul(value ^ (value >>> 16), 0x85ebca6b);
    value = Math.imul(value ^ (value >>> 13), 0xc2b2ae35);

    return (value ^ (value >>> 16)) >>> 0;
}
