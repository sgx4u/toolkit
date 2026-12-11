import type { CreateRangeArgumentsType } from "./create-range.type.js";
import { rangeError, typeError } from "../utils/errors.util.js";
import { assertFiniteNumber } from "../utils/number.util.js";
import { maximumResultCount } from "../utils/result-limit.util.js";

/**
 * Builds a numeric range.
 *
 * `createRange(3)` is `[0, 1, 2]`. `start` defaults to `0` and `step`
 * defaults to `1`. The end is excluded unless `inclusive` is true. Values
 * use `start + index * step` and stop before passing the end. A step whose
 * sign points away from `end` returns `[]`. This function never returns
 * `undefined`.
 *
 * @throws {@link TypeError} When a bound is not a number.
 * @throws {@link RangeError} When a bound is not finite, when `step` is `0`, or when the range would be longer than one million values.
 */
export function createRange(end: number): number[];
/**
 * @throws {@link TypeError} When a bound is not a number.
 * @throws {@link RangeError} When a bound is not finite, when `step` is `0`, or when the range would be longer than one million values.
 */
export function createRange(
    createRangeArguments: CreateRangeArgumentsType,
): number[];
export function createRange(input: unknown): number[] {
    if (typeof input === "number") {
        return buildRange({
            start: 0,
            end: assertFiniteNumber({
                functionName: "createRange",
                name: "end",
                value: input,
            }),
            step: 1,
            inclusive: false,
        });
    }

    if (input === null || typeof input !== "object" || Array.isArray(input)) {
        throw typeError({
            functionName: "createRange",
            name: "end",
            requirement: "a finite number",
            received: input,
        });
    }

    const createRangeArguments = input as CreateRangeArgumentsType;
    const start =
        createRangeArguments.start === undefined
            ? 0
            : assertFiniteNumber({
                  functionName: "createRange",
                  name: "start",
                  value: createRangeArguments.start,
              });
    const end = assertFiniteNumber({
        functionName: "createRange",
        name: "end",
        value: createRangeArguments.end,
    });
    const step =
        createRangeArguments.step === undefined
            ? 1
            : assertFiniteNumber({
                  functionName: "createRange",
                  name: "step",
                  value: createRangeArguments.step,
              });
    if (step === 0) {
        throw rangeError({
            functionName: "createRange",
            name: "step",
            requirement: "a non-zero finite number",
            received: step,
        });
    }

    return buildRange({
        start,
        end,
        step,
        inclusive: createRangeArguments.inclusive === true,
    });
}

/**
 * Fills the range with index math.
 *
 * The length comes from the step count, not from comparing each value with
 * `end`: `0.1 * 3` lands just past `0.3`, and other values land just short.
 * A count within a small tolerance of a whole number `n` makes value `n` the
 * end, kept only when `inclusive` is true.
 *
 * @param step - A non-zero finite distance.
 * @throws {@link RangeError} When the range is longer than one million values.
 */
function buildRange({
    start,
    end,
    step,
    inclusive,
}: {
    start: number;
    end: number;
    step: number;
    inclusive: boolean;
}): number[] {
    if (start === end) return inclusive ? [start] : [];

    const span = end - start;
    // Bounds near the largest number overflow the subtraction, not the division.
    const steps = Number.isFinite(span)
        ? span / step
        : end / step - start / step;
    if (steps < 0) return [];

    const landingIndex = Math.round(steps);
    const landsOnEnd =
        landingIndex >= 1 && isNear({ left: steps, right: landingIndex });
    let length = Math.floor(steps) + 1;
    if (landsOnEnd) length = inclusive ? landingIndex + 1 : landingIndex;
    // Also rejects an infinite count from a step far smaller than the span.
    if (!(length <= maximumResultCount)) {
        throw finiteRangeError(end);
    }

    const values: number[] = [];
    for (let index = 0; index < length; index += 1) {
        const value = start + index * step;
        // index * step overflows first when the bounds are that far apart.
        values.push(
            Number.isFinite(value)
                ? value
                : (start / 2 + index * (step / 2)) * 2,
        );
    }

    return values;
}

function finiteRangeError(end: number): RangeError {
    return rangeError({
        functionName: "createRange",
        name: "end",
        requirement: `at most ${maximumResultCount} steps from "start"`,
        received: end,
    });
}

/**
 * @returns `true` when the two numbers are within a small relative tolerance.
 */
function isNear({ left, right }: { left: number; right: number }): boolean {
    const scale = Math.max(1, Math.abs(left), Math.abs(right));
    return Math.abs(left - right) <= 1e-9 * scale;
}
