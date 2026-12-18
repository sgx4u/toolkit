/**
 * The power of ten that turns every value into a whole number, read from the
 * decimal text of each value. `0.1` and `2.25` give `100`.
 *
 * Arithmetic on the scaled whole numbers is exact, so a result divided by the
 * scale is the decimal the caller meant, such as `0.3`, not
 * `0.30000000000000004`.
 */
export function getDecimalScale(values: readonly number[]): number {
    let places = 0;
    for (const value of values) {
        places = Math.max(places, countDecimalPlaces(value));
    }

    return 10 ** places;
}

/** Turns a value into the whole number it stands for at `scale`. */
export function toScaled(value: number, scale: number): number {
    return Math.round(value * scale);
}

/** Counts the digits after the decimal point in the text of a number. */
function countDecimalPlaces(value: number): number {
    // `String(1e-7)` is "1e-7" and `String(1.5e-7)` is "1.5e-7".
    const [digits, exponent] = String(value).split("e") as [string, string?];
    const fractionLength = digits.split(".")[1]?.length ?? 0;

    return Math.max(0, fractionLength - Number(exponent ?? 0));
}
