import type { CreateRangeArgumentsType } from "./create-range.type.js";
import { numberError } from "../utils/number.util.js";
import { assertResultCount } from "../utils/result-limit.util.js";

/**
 * Builds a range of numbers from `start` by `step`.
 *
 * `createRange(end)` is the same as `createRange({ end })`. A value is the
 * decimal it was meant to be: the function counts the steps and builds every
 * value from whole numbers at the decimal scale of `start` and `step`,
 * so `createRange({ start: 0, end: 1, step: 0.1 })` holds `0.3`, not
 * `0.30000000000000004`, and an inclusive `end` that a step lands on is part of
 * the range, exactly as passed. `end` is not part of the range when no step
 * lands on it. When `start` and `step` have more digits together than a number
 * can scale exactly, such as `1` and `1 / 3`, both are used as they are, and a
 * step still counts as landing on `end` when it misses it only by rounding
 * error.
 *
 * A `step` that points away from `end` gives `[]`. When `start` equals `end`,
 * the result is `[]`, or `[start]` when `inclusive` is `true`.
 *
 * @throws {@link RangeError} When `step` is `0`, when a value is `NaN`, or when the range would hold more than 1,000,000 values. The last case throws before any value is built.
 * @decision Values are built from whole numbers at the decimal scale of the inputs, so `0.1 * 3` gives `0.3`; with a step far below the spacing of adjacent numbers, values can repeat.
 * @example
 * createRange(3) // [0, 1, 2]
 * createRange({ start: 5, end: 1, step: -2 }) // [5, 3]
 * createRange({ start: 0, end: 0.3, step: 0.1, inclusive: true }) // [0, 0.1, 0.2, 0.3]
 * @see {@link getConsecutiveRanges} Groups numbers into runs of consecutive integers.
 */
export function createRange(end: number): number[];
export function createRange(
    createRangeArguments: CreateRangeArgumentsType,
): number[];
export function createRange(
    input: number | CreateRangeArgumentsType,
): number[] {
    const {
        start = 0,
        end,
        step = 1,
        inclusive = false,
    }: CreateRangeArgumentsType = typeof input === "number"
        ? { end: input }
        : input;
    const functionName = "createRange";
    for (const [name, value] of Object.entries({ start, end, step })) {
        if (Number.isNaN(value)) {
            throw numberError({ functionName, name, value }, "a number");
        }
    }

    if (step === 0) {
        throw numberError(
            { functionName, name: "step", value: step },
            "a non-zero number",
        );
    }

    const { scale, scaledStart, scaledStep } = scaleToWholeNumbers({
        start,
        step,
    });
    const steps = countSteps({
        start: scaledStart,
        end: end * scale,
        step: scaledStep,
    });
    if (steps < 0) return [];

    const count = inclusive ? Math.floor(steps) + 1 : Math.ceil(steps);
    assertResultCount({ functionName, count });

    return Array.from({ length: count }, (_, index) =>
        index === steps ? end : (scaledStart + index * scaledStep) / scale,
    );
}

/**
 * Turns `start` and `step` into whole numbers at their decimal scale, so every
 * value of the range is exact. `end` has no part in it, because a computed one
 * such as `1.1 + 2.2` has digits the values do not need.
 *
 * A `start` of `1` with a `step` of `1 / 3` has so many digits that the whole
 * numbers would be too large to be exact. The inputs then stay as they are, with a scale of 1.
 */
function scaleToWholeNumbers({
    start,
    step,
}: {
    start: number;
    step: number;
}): {
    scale: number;
    scaledStart: number;
    scaledStep: number;
} {
    const scale = getDecimalScale([start, step]);
    const scaledStart = Math.round(start * scale);
    const scaledStep = Math.round(step * scale);

    return Number.isSafeInteger(scaledStart) && Number.isSafeInteger(scaledStep)
        ? { scale, scaledStart, scaledStep }
        : { scale: 1, scaledStart: start, scaledStep: step };
}

/**
 * Counts the steps from `start` to `end`. A count that misses a whole number
 * only by rounding error is that number: `0.7 / (0.7 / 3)` can be
 * `3.0000000000000004`, which would add a value to the range.
 */
function countSteps({
    start,
    end,
    step,
}: {
    start: number;
    end: number;
    step: number;
}): number {
    const steps = (end - start) / step;
    const rounded = Math.round(steps);
    // Whole numbers subtract exactly, so only the division can round.
    const isExact = [start, end, step].every(Number.isSafeInteger);
    const error = isExact
        ? Math.abs(steps)
        : Math.max(Math.abs(start), Math.abs(end)) / Math.abs(step);

    return Math.abs(steps - rounded) <= 4 * Number.EPSILON * error
        ? rounded
        : steps;
}

/**
 * The power of ten that turns every value into a whole number, read from the
 * decimal text of each value. `0.1` and `2.25` give `100`.
 *
 * Arithmetic on the scaled whole numbers is exact, so a result divided by the
 * scale is the decimal the caller meant, such as `0.3`, not
 * `0.30000000000000004`.
 */
function getDecimalScale(values: readonly number[]): number {
    let places = 0;
    for (const value of values) {
        places = Math.max(places, countDecimalPlaces(value));
    }

    return 10 ** places;
}

/** Counts the digits after the decimal point in the text of a number. */
function countDecimalPlaces(value: number): number {
    // `String(1e-7)` is "1e-7" and `String(1.5e-7)` is "1.5e-7".
    const [digits, exponent] = String(value).split("e") as [string, string?];
    const fractionLength = digits.split(".")[1]?.length ?? 0;

    return Math.max(0, fractionLength - Number(exponent ?? 0));
}
