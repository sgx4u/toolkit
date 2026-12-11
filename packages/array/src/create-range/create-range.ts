import type { CreateRangeArgumentsType } from "./create-range.type.js";
import { rangeError, typeError } from "../utils/errors.util.js";
import { assertFiniteNumber } from "../utils/number.util.js";
import { assertResultCount } from "../utils/result-limit.util.js";

/**
 * Builds a numeric range.
 *
 * `createRange(3)` is `[0, 1, 2]`. `start` defaults to `0` and `step`
 * defaults to `1`. The end is excluded unless `inclusive` is true. Values
 * use `start + index * step` and never pass the end; an inclusive end that
 * a step lands on is `end` exactly. A step whose sign points away from
 * `end` returns `[]`. This function never returns `undefined`.
 *
 * @throws {@link TypeError} When a bound is not a number.
 * @throws {@link RangeError} When a bound is not finite, when `step` is `0`, or when the range would be longer than one million values.
 */
export function createRange(end: number): number[];
/**
 * @throws {@link TypeError} When a bound is not a number, or when `inclusive` is present and is not a boolean.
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
    if (
        createRangeArguments.inclusive !== undefined &&
        typeof createRangeArguments.inclusive !== "boolean"
    ) {
        throw typeError({
            functionName: "createRange",
            name: "inclusive",
            requirement: "a boolean",
            received: createRangeArguments.inclusive,
        });
    }

    return buildRange({
        start,
        end,
        step,
        inclusive: createRangeArguments.inclusive ?? false,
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
        landingIndex >= 1 &&
        Math.abs(steps - landingIndex) <=
            roundingTolerance({ start, end, step, steps });
    let length = Math.floor(steps) + 1;
    if (landsOnEnd) length = inclusive ? landingIndex + 1 : landingIndex;
    // A unit step leaves the bounds to decide the count, and the one farther
    // from zero is the likelier cause; any other step is the likelier cause.
    const startDrives = Math.abs(start) > Math.abs(end);
    const limitName =
        Math.abs(step) !== 1 ? "step" : startDrives ? "start" : "end";
    // Also rejects an infinite count from a step far smaller than the span.
    assertResultCount({
        functionName: "createRange",
        name: limitName,
        received: Math.abs(step) !== 1 ? step : startDrives ? start : end,
        count: length,
        results: "values",
    });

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

    // The step that lands on `end` is `end` itself, not a rounded
    // neighbour such as 0.30000000000000004, so it never passes `end`.
    if (landsOnEnd && inclusive) values[length - 1] = end;
    return values;
}

/**
 * Rounding in `end - start` is at most a unit in the last place of each
 * bound, and a step such as `0.1` is off by a unit in its last place,
 * which grows with the count. Twice machine epsilon of each bound over the
 * step plus the count covers both, with about twice the largest error
 * measured, and still tells `1e12 + 10.003` from `1e12 + 10`. binItems uses
 * the same formula. Once the bounds are about 5e14 times the step, the
 * tolerance passes half a step and the count rounds to the nearest whole
 * number. Each bound is divided on its own, so bounds near the largest
 * number stay finite.
 *
 * @returns How far the step count may sit from a whole number and still land on it.
 */
function roundingTolerance({
    start,
    end,
    step,
    steps,
}: {
    start: number;
    end: number;
    step: number;
    steps: number;
}): number {
    return (
        2 *
        Number.EPSILON *
        (Math.abs(start / step) + Math.abs(end / step) + steps)
    );
}
