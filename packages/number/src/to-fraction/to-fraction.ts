import type {
    FractionType,
    ToFractionArgumentsType,
} from "./to-fraction.type.js";

/**
 * Writes a number as the closest fraction with a limited denominator.
 *
 * A number that is not finite or too large, or a `maximumDenominator` that is
 * not a whole number above 0, gives `undefined`.
 *
 * @example
 * toFraction(0.75) // { numerator: 3, denominator: 4 }
 * toFraction({ value: Math.PI, maximumDenominator: 10 }) // { numerator: 22, denominator: 7 }
 * @see {@link getGreatestCommonDivisor} Reduces a fraction you already have.
 */
export function toFraction(
    input: number | ToFractionArgumentsType,
): FractionType | undefined {
    const { value, maximumDenominator = 10_000 } =
        typeof input === "number" ? { value: input } : input;
    if (!Number.isSafeInteger(maximumDenominator) || maximumDenominator < 1) {
        return undefined;
    }
    if (!(Math.abs(value) <= Number.MAX_SAFE_INTEGER)) return undefined;

    const fraction = findClosest(Math.abs(value), maximumDenominator);
    if (value < 0 && fraction.numerator > 0) {
        fraction.numerator = -fraction.numerator;
    }

    return fraction;
}

/** The fraction closest to `target`, from its continued fraction. */
function findClosest(target: number, maximum: number): FractionType {
    let previous = { numerator: 0, denominator: 1 };
    let current = { numerator: 1, denominator: 0 };
    let rest = target;
    // The denominators grow at least as fast as the Fibonacci numbers, so one is
    // soon exact or past `maximum`.
    for (;;) {
        const whole = Math.floor(rest);
        const next = extend(previous, current, whole);
        if (next.denominator > maximum) {
            const count = Math.floor(
                (maximum - previous.denominator) / current.denominator,
            );
            const between = extend(previous, current, count);

            return distance(between, target) < distance(current, target)
                ? between
                : current;
        }

        previous = current;
        current = next;
        if (current.numerator / current.denominator === target) return current;
        rest = 1 / (rest - whole);
    }
}

/** The fraction `count` steps of `current` past `previous`. */
function extend(
    previous: FractionType,
    current: FractionType,
    count: number,
): FractionType {
    return {
        numerator: previous.numerator + count * current.numerator,
        denominator: previous.denominator + count * current.denominator,
    };
}

/** How far a fraction is from `target`. */
function distance(fraction: FractionType, target: number): number {
    return Math.abs(fraction.numerator / fraction.denominator - target);
}
