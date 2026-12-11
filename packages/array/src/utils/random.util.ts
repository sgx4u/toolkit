import { rangeError, typeError } from "./errors.util.js";

const uint32Range = 4_294_967_296;

/**
 * Picks the random source for one shuffle or sample.
 *
 * A finite `seed` wins over `random`. Otherwise `random` is used when it is
 * a function. Otherwise `Math.random` is used. A supplied `random` must
 * return a number in `[0, 1)` each time it is called.
 *
 * @throws {@link RangeError} When `seed` is not finite, or when `random` returns a value outside `[0, 1)`, `NaN` included.
 * @throws {@link TypeError} When `seed` is not a number, or `random` is present and is not a function.
 */
export function resolveRandom(options: {
    functionName: string;
    random?: unknown;
    seed?: unknown;
}): () => number {
    const functionName = options.functionName;
    if (options.seed !== undefined) {
        if (typeof options.seed !== "number") {
            throw typeError({
                functionName: functionName,
                name: "seed",
                requirement: "a finite number",
                received: options.seed,
            });
        }

        if (!Number.isFinite(options.seed)) {
            throw rangeError({
                functionName: functionName,
                name: "seed",
                requirement: "a finite number",
                received: options.seed,
            });
        }

        return createSeededRandom(options.seed);
    }

    if (options.random === undefined) return Math.random;
    if (typeof options.random !== "function") {
        throw typeError({
            functionName: functionName,
            name: "random",
            requirement: "a function",
            received: options.random,
        });
    }

    const random = options.random as () => number;
    return () => {
        const value = random();
        // Written as a negated range so that NaN, which fails every comparison, is rejected.
        if (typeof value !== "number" || !(value >= 0 && value < 1)) {
            throw rangeError({
                functionName: functionName,
                name: "random",
                requirement: "a function that returns a number in [0, 1)",
                received: value,
            });
        }

        return value;
    };
}

/**
 * An integer index in `0..upperExclusive` using `random`.
 *
 * @param random - A source of numbers in `[0, 1)`.
 * @param upperExclusive - A positive integer. The result is strictly less.
 */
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
 * A deterministic 32-bit generator for one seed.
 *
 * Both 32-bit halves of the seed's double are mixed into the first state,
 * so the sign, the fraction and the high bits all count, and nearby seeds
 * such as `1` and `2` start far apart. `-0` is read as `0`. The
 * generator is mulberry32. Two calls with the same seed return the same
 * sequence, and calls with different seeds do not share state.
 *
 * @param seed - A finite number.
 * @returns A function that returns numbers in `[0, 1)`.
 */
export function createSeededRandom(seed: number): () => number {
    const view = new DataView(new ArrayBuffer(8));
    view.setFloat64(0, seed === 0 ? 0 : seed);
    let state = mixBits(mixBits(view.getUint32(0)) ^ view.getUint32(4));

    return () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let value = Math.imul(state ^ (state >>> 15), state | 1);
        value ^= value + Math.imul(value ^ (value >>> 7), value | 61);

        return ((value ^ (value >>> 14)) >>> 0) / uint32Range;
    };
}

/**
 * The murmur3 32-bit finalizer: every input bit changes about half the
 * output bits.
 */
function mixBits(input: number): number {
    let value = input >>> 0;
    value = Math.imul(value ^ (value >>> 16), 0x85eb_ca6b);
    value = Math.imul(value ^ (value >>> 13), 0xc2b2_ae35);

    return (value ^ (value >>> 16)) >>> 0;
}
