/** A decimal number as `digits / 10 ** scale`. */
export type DecimalType = {
    digits: bigint;
    scale: number;
};

/**
 * Reads the shortest decimal text of `value`, so `0.1` is one tenth and not the
 * binary fraction nearest to it. A value that is not finite gives `undefined`.
 */
export function readDecimal(value: number): DecimalType | undefined {
    if (!Number.isFinite(value)) return undefined;

    const [mantissa = "", exponent = "0"] = String(value).split("e");
    const [whole = "", fraction = ""] = mantissa.split(".");

    return {
        digits: BigInt(`${whole}${fraction}`),
        scale: fraction.length - Number(exponent),
    };
}

/** The number nearest to a decimal, or `undefined` when it is too large. */
export function toNumber({ digits, scale }: DecimalType): number | undefined {
    const value = Number(`${digits}e${-scale}`);

    return Number.isFinite(value) ? value : undefined;
}

/**
 * Numbers as whole digits at one shared scale, or `undefined` when one is not
 * finite. There is at least one number.
 */
export function alignDecimals<const Values extends readonly number[]>(
    values: Values,
): { digits: { [Index in keyof Values]: bigint }; scale: number } | undefined {
    const decimals: DecimalType[] = [];
    let scale = -Infinity;
    for (const value of values) {
        const decimal = readDecimal(value);
        if (decimal === undefined) return undefined;
        decimals.push(decimal);
        scale = Math.max(scale, decimal.scale);
    }

    const digits = decimals.map(
        (decimal) => decimal.digits * 10n ** BigInt(scale - decimal.scale),
    );

    return { digits: digits as { [Index in keyof Values]: bigint }, scale };
}

/** `first + second` in decimal. */
export function addDecimals(first: number, second: number): number | undefined {
    const aligned = alignDecimals([first, second]);
    if (aligned === undefined) return undefined;

    const [left, right] = aligned.digits;

    return toNumber({ digits: left + right, scale: aligned.scale });
}

/** `first * second` in decimal, then divided by `10 ** shift`. */
export function multiplyDecimals(
    first: number,
    second: number,
    shift = 0,
): number | undefined {
    const left = readDecimal(first);
    const right = readDecimal(second);
    if (left === undefined || right === undefined) return undefined;

    return toNumber({
        digits: left.digits * right.digits,
        scale: left.scale + right.scale + shift,
    });
}

/**
 * The product of `dividends` divided by the product of `divisors`, in decimal.
 * Both products are exact, so only the result is rounded. A divisor of 0 gives
 * `undefined`.
 */
export function divideDecimals(
    dividends: readonly number[],
    divisors: readonly number[],
): number | undefined {
    const top = multiplyExactly(dividends);
    const bottom = multiplyExactly(divisors);
    if (top === undefined || bottom === undefined || bottom.digits === 0n) {
        return undefined;
    }

    // 80 quotient digits: more than it takes to tell a quotient from the middle
    // of two numbers, so the digits cut off never change the result.
    const places = Math.max(
        0,
        80 + String(bottom.digits).length - String(top.digits).length,
    );

    return toNumber({
        digits: (top.digits * 10n ** BigInt(places)) / bottom.digits,
        scale: top.scale - bottom.scale + places,
    });
}

/** The exact product of `values`, or `undefined` when one is not finite. */
function multiplyExactly(values: readonly number[]): DecimalType | undefined {
    let digits = 1n;
    let scale = 0;
    for (const value of values) {
        const decimal = readDecimal(value);
        if (decimal === undefined) return undefined;
        digits *= decimal.digits;
        scale += decimal.scale;
    }

    return { digits, scale };
}
