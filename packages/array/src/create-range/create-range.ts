import type { CreateRangeArgumentsType } from "./create-range.type.js";
import { rangeError, typeError } from "../utils/errors.util.js";
import { assertFiniteNumber } from "../utils/number.util.js";

const maximumRangeLength = 1_000_000;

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
 * @param step - A non-zero finite distance.
 * @throws {@link RangeError} When the range is not finite or is longer than one million values.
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

    const steps = (end - start) / step;
    if (steps < 0) return [];
    if (!Number.isFinite(steps)) {
        throw finiteRangeError(end);
    }

    const upperBound = Math.floor(steps) + 1;
    if (!Number.isFinite(upperBound) || upperBound > maximumRangeLength + 1) {
        throw finiteRangeError(end);
    }

    const stepsAreNearInteger = isNear({
        left: steps,
        right: Math.round(steps),
    });
    const landingIndex = Math.round(steps);
    const values: number[] = [];
    for (let index = 0; index < upperBound; index += 1) {
        const value = start + index * step;
        if (isStrictlyBefore({ value, end, step })) {
            values.push(value);
            continue;
        }

        if (
            inclusive &&
            (isNear({ left: value, right: end }) ||
                (stepsAreNearInteger && index === landingIndex))
        ) {
            values.push(value);
        }
        break;
    }

    if (values.length > maximumRangeLength) {
        throw finiteRangeError(end);
    }

    return values;
}

function finiteRangeError(end: number): RangeError {
    return rangeError({
        functionName: "createRange",
        name: "end",
        requirement: `at most ${maximumRangeLength} steps from "start"`,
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

/**
 * @returns `true` when `value` has not reached `end`.
 */
function isStrictlyBefore({
    value,
    end,
    step,
}: {
    value: number;
    end: number;
    step: number;
}): boolean {
    if (step > 0) return value < end;

    return value > end;
}
