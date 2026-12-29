import { roundNumber } from "@sgx4u/number";
import type { RoundingModeType } from "@sgx4u/number";

/** An exact fraction. The denominator is above 0. */
export type RatioType = {
    numerator: bigint;
    denominator: bigint;
};

/** Longest text read as a decimal, so that no `bigint` grows without limit. */
const maximumLength = 100;

/**
 * A number, or a plain decimal text such as `"-12.50"`, as an exact fraction,
 * or `undefined` when it is neither.
 */
export function readRatio(value: number | string): RatioType | undefined {
    const text = typeof value === "number" ? String(value) : value;
    if (text.length > maximumLength) return undefined;

    const parts = /^([+-]?)(\d*)(?:\.(\d*))?(?:e([+-]\d+))?$/.exec(text);
    if (parts === null) return undefined;

    const [, sign, whole = "", fraction = "", exponent] = parts;
    // Only `String` of a number may write an exponent.
    if (whole + fraction === "") return undefined;
    if (exponent !== undefined && typeof value !== "number") return undefined;

    const scale = fraction.length - Number(exponent ?? 0);
    const digits = BigInt(whole + fraction) * (sign === "-" ? -1n : 1n);

    return scale > 0
        ? { numerator: digits, denominator: 10n ** BigInt(scale) }
        : { numerator: digits * 10n ** BigInt(-scale), denominator: 1n };
}

/** {@link readRatio} of an argument that must be 0 or more. */
export function requireRatio(
    value: number | string,
    functionName: string,
    argument: string,
): RatioType {
    const ratio = readRatio(value);
    if (ratio === undefined || ratio.numerator < 0n) {
        throw new RangeError(
            `${functionName}: ${argument} must be a number of 0 or more, received ${value}`,
        );
    }

    return ratio;
}

/**
 * `numerator / denominator` as a whole number, rounded once by the exact
 * value. The denominator must be above 0.
 */
export function divideRounded(
    numerator: bigint,
    denominator: bigint,
    mode: RoundingModeType,
): bigint {
    const quotient = numerator / denominator;
    const remainder = numerator % denominator;
    if (remainder === 0n) return quotient;

    const twice = 2n * (remainder < 0n ? -remainder : remainder);
    let part = 0.5;
    if (twice !== denominator) part = twice < denominator ? 0.25 : 0.75;
    // `roundNumber` applies the mode to a small number with the same sign,
    // parity and side of a half as the exact quotient.
    const parity = quotient % 2n;
    const small = Number(parity) + (numerator < 0n ? -part : part);

    return quotient - parity + BigInt(roundNumber({ value: small, mode })!);
}

/** The sum of two fractions, in lowest terms. */
export function addRatios(first: RatioType, second: RatioType): RatioType {
    const numerator =
        first.numerator * second.denominator +
        second.numerator * first.denominator;
    const denominator = first.denominator * second.denominator;
    const divisor = getCommonDivisor(numerator, denominator);

    return {
        numerator: numerator / divisor,
        denominator: denominator / divisor,
    };
}

/** The greatest common divisor of two whole numbers of 0 or more. */
export function getCommonDivisor(first: bigint, second: bigint): bigint {
    let divisor = first;
    let rest = second;
    while (rest !== 0n) [divisor, rest] = [rest, divisor % rest];

    return divisor;
}
