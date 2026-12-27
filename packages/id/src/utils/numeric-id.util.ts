import { ID_ALPHABETS } from "../constants/id-alphabets.constant.js";
import { readInteger } from "./integer.util.js";
import { readAlphabet } from "./random.util.js";

/** The largest number an id can hold: 2^64 - 1. */
export const maximumNumericId: bigint = 0xffff_ffff_ffff_ffffn;

/** How often a number is scrambled. */
const rounds = 4;

/** What both directions work from. */
export type NumericIdSettingsType = {
    characters: string[];
    minimumLength: number;
};

/**
 * Checks the alphabet and the minimum length.
 *
 * @throws {RangeError} When one of them is out of range.
 * @example
 * readNumericIdSettings({ functionName: "encodeNumericId" }).minimumLength // 6
 */
export function readNumericIdSettings({
    alphabet = ID_ALPHABETS.base62,
    functionName,
    minimumLength = 6,
}: {
    alphabet?: string | undefined;
    functionName: string;
    minimumLength?: number | undefined;
}): NumericIdSettingsType {
    return {
        characters: readAlphabet({ alphabet, functionName }),
        minimumLength: readInteger({
            functionName,
            name: "minimumLength",
            value: minimumLength,
            minimum: 1,
            maximum: 64,
        }),
    };
}

/**
 * Returns how many characters the text of `value` has: the digits it needs, or
 * the minimum length when that is more.
 *
 * @example
 * getNumericIdLength({
 *     value: 100n,
 *     characters: [..."0123456789"],
 *     minimumLength: 1,
 * }) // 3
 */
export function getNumericIdLength({
    characters,
    minimumLength,
    value,
}: NumericIdSettingsType & { value: bigint }): number {
    const base = BigInt(characters.length);
    let digits = 1;
    for (let rest = value / base; rest > 0n; rest /= base) digits += 1;

    return Math.max(minimumLength, digits);
}

/**
 * Writes `value` as a text of `length` characters that looks unrelated to the
 * texts of the numbers next to it.
 *
 * Every step is one-to-one on the numbers of `length` digits, so two numbers
 * never share a text. It hides an order; it is not encryption.
 *
 * @example
 * writeNumericId({ value: 0n, length: 1, characters: ["a", "b"] }).length // 1
 */
export function writeNumericId({
    characters,
    length,
    value,
}: {
    characters: string[];
    length: number;
    value: bigint;
}): string {
    const base = BigInt(characters.length);
    const size = base ** BigInt(length);
    const { multiplier, increment } = readScramble({ base, size });
    let scrambled = value;
    for (let round = 0; round < rounds; round += 1) {
        scrambled = (scrambled * multiplier + increment) % size;
        scrambled = reverseDigits({ value: scrambled, base, length });
    }

    let text = "";
    for (let index = 0; index < length; index += 1) {
        text = characters[Number(scrambled % base)] + text;
        scrambled /= base;
    }

    return text;
}

/**
 * Reads the number back from a text of {@link writeNumericId}, or `undefined`
 * when a character is not in the alphabet.
 *
 * @example
 * readNumericId({ text: "?", characters: ["a", "b"] }) // undefined
 */
export function readNumericId({
    characters,
    text,
}: {
    characters: string[];
    text: string;
}): bigint | undefined {
    const base = BigInt(characters.length);
    let value = 0n;
    let length = 0;
    for (const character of text) {
        const digit = characters.indexOf(character);
        if (digit === -1) return undefined;

        value = value * base + BigInt(digit);
        length += 1;
    }

    const size = base ** BigInt(length);
    const { multiplier, increment } = readScramble({ base, size });
    const inverse = invert({ value: multiplier, modulus: size });
    for (let round = 0; round < rounds; round += 1) {
        value = reverseDigits({ value, base, length });
        value = ((value - increment + size) * inverse) % size;
    }

    return value;
}

/** The multiplier and increment for numbers below `size`. */
function readScramble({ base, size }: { base: bigint; size: bigint }): {
    multiplier: bigint;
    increment: bigint;
} {
    // The golden ratio, 0.618, of the range spreads neighbours far apart. It is
    // exact to the last digit: a rounded one ends in zeros for a long text of
    // digits, and those barely mix.
    let multiplier = (multiplyByRootOfFive(size) - size) / 2n;
    // It can be undone only when it shares no factor with the base.
    while (greatestCommonDivisor(multiplier, base) !== 1n) multiplier += 1n;

    return { multiplier, increment: (size * 7n) / 11n };
}

/** The square root of 5 times `size`, rounded down, by Newton's method. */
function multiplyByRootOfFive(size: bigint): bigint {
    const square = 5n * size * size;
    // Newton's method needs a start that is not below the root, and one just
    // above it saves most of the steps.
    let root = (size * 2_236_067_978n) / 1_000_000_000n;
    let next = (root + square / root) / 2n;
    while (next < root) {
        root = next;
        next = (root + square / root) / 2n;
    }

    return root;
}

/** Reads the `length` digits of `value` from the other end. */
function reverseDigits({
    base,
    length,
    value,
}: {
    base: bigint;
    length: number;
    value: bigint;
}): bigint {
    let rest = value;
    let reversed = 0n;
    for (let index = 0; index < length; index += 1) {
        reversed = reversed * base + (rest % base);
        rest /= base;
    }

    return reversed;
}

/** The number that undoes a multiplication by `value`, modulo `modulus`. */
function invert({
    modulus,
    value,
}: {
    modulus: bigint;
    value: bigint;
}): bigint {
    let [remainder, next] = [modulus, value % modulus];
    let [factor, nextFactor] = [0n, 1n];
    while (next !== 0n) {
        const quotient = remainder / next;
        [remainder, next] = [next, remainder - quotient * next];
        [factor, nextFactor] = [nextFactor, factor - quotient * nextFactor];
    }

    return factor < 0n ? factor + modulus : factor;
}

/** Euclid's greatest common divisor. */
function greatestCommonDivisor(first: bigint, second: bigint): bigint {
    let [left, right] = [first, second];
    while (right !== 0n) [left, right] = [right, left % right];

    return left;
}
