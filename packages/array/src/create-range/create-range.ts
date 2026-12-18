import type { CreateRangeArgumentsType } from "./create-range.type.js";
import { getDecimalScale, toScaled } from "../utils/decimal.util.js";
import { numberError } from "../utils/number.util.js";
import { assertResultCount } from "../utils/result-limit.util.js";

/**
 * Builds a range of numbers from `start` by `step`.
 *
 * `createRange(end)` is the same as `createRange({ end })`. A value is the
 * decimal it was meant to be: the function counts the steps and builds every
 * value from whole numbers at the decimal scale of `start`, `end` and `step`,
 * so `createRange({ start: 0, end: 1, step: 0.1 })` holds `0.3`, not
 * `0.30000000000000004`, and an inclusive `end` that a step lands on is part of
 * the range. `end` is not part of the range when no step lands on it.
 *
 * A `step` that points away from `end` gives `[]`. When `start` equals `end`,
 * the result is `[]`, or `[start]` when `inclusive` is `true`.
 *
 * @throws {@link RangeError} When `step` is `0`, or when the range would hold more than 1,000,000 values. The last case throws before any value is built.
 * @decision Values are built from whole numbers at the decimal scale of the inputs, so `0.1 * 3` gives `0.3`; with a step far below the spacing of adjacent numbers, values can repeat.
 * @example
 * createRange(3) // [0, 1, 2]
 * createRange({ start: 5, end: 1, step: -2 }) // [5, 3]
 * createRange({ start: 0, end: 0.3, step: 0.1, inclusive: true }) // [0, 0.1, 0.2, 0.3]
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
    if (step === 0) {
        throw numberError(
            { functionName, name: "step", value: step },
            "a non-zero number",
        );
    }

    // Whole numbers at the decimal scale of the inputs, so the count of steps
    // and every value are exact.
    const scale = getDecimalScale([start, end, step]);
    const scaledStart = toScaled(start, scale);
    const scaledStep = toScaled(step, scale);
    const steps = (toScaled(end, scale) - scaledStart) / scaledStep;
    if (steps < 0) return [];

    const count = inclusive ? Math.floor(steps) + 1 : Math.ceil(steps);
    assertResultCount({ functionName, count });

    return Array.from(
        { length: count },
        (_, index) => (scaledStart + index * scaledStep) / scale,
    );
}
