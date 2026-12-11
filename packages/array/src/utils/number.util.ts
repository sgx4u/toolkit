import { rangeError, typeError } from "./errors.util.js";

/**
 * Requires a positive finite integer.
 *
 * A non-number is a type error. A number that is not a positive integer is
 * a range error, including `0`, fractions, and infinities.
 */
export function assertPositiveInteger({
    functionName,
    name,
    value,
}: {
    functionName: string;
    name: string;
    value: unknown;
}): number {
    if (typeof value !== "number") {
        throw typeError({
            functionName: functionName,
            name,
            requirement: "a positive finite integer",
            received: value,
        });
    }

    if (!Number.isInteger(value) || value < 1) {
        throw rangeError({
            functionName: functionName,
            name,
            requirement: "a positive finite integer",
            received: value,
        });
    }

    return value;
}

/**
 * Requires a finite integer greater than or equal to 0.
 *
 * @throws {@link TypeError} When `value` is not a number.
 * @throws {@link RangeError} When `value` is negative, fractional, or not finite.
 */
export function assertNonNegativeInteger({
    functionName,
    name,
    value,
}: {
    functionName: string;
    name: string;
    value: unknown;
}): number {
    if (typeof value !== "number") {
        throw typeError({
            functionName: functionName,
            name,
            requirement: "a finite integer greater than or equal to 0",
            received: value,
        });
    }

    if (!Number.isInteger(value) || value < 0) {
        throw rangeError({
            functionName: functionName,
            name,
            requirement: "a finite integer greater than or equal to 0",
            received: value,
        });
    }

    return value;
}

/**
 * Requires any finite integer, including negatives.
 *
 * @throws {@link TypeError} When `value` is not a number.
 * @throws {@link RangeError} When `value` is not a finite integer.
 */
export function assertInteger({
    functionName,
    name,
    value,
}: {
    functionName: string;
    name: string;
    value: unknown;
}): number {
    if (typeof value !== "number") {
        throw typeError({
            functionName: functionName,
            name,
            requirement: "a finite integer",
            received: value,
        });
    }

    if (!Number.isInteger(value)) {
        throw rangeError({
            functionName: functionName,
            name,
            requirement: "a finite integer",
            received: value,
        });
    }

    return value;
}

/**
 * Requires a finite number.
 *
 * @throws {@link TypeError} When `value` is not a number.
 * @throws {@link RangeError} When `value` is `NaN` or an infinity.
 */
export function assertFiniteNumber({
    functionName,
    name,
    value,
}: {
    functionName: string;
    name: string;
    value: unknown;
}): number {
    if (typeof value !== "number") {
        throw typeError({
            functionName: functionName,
            name,
            requirement: "a finite number",
            received: value,
        });
    }

    if (!Number.isFinite(value)) {
        throw rangeError({
            functionName: functionName,
            name,
            requirement: "a finite number",
            received: value,
        });
    }

    return value;
}

/**
 * Positive finite integer, or `Infinity`.
 *
 * Used for async concurrency. `Infinity` means no cap.
 *
 * @param value - The candidate. `undefined` stays `undefined`.
 * @returns The validated limit, or `undefined` when it was omitted.
 * @throws {@link TypeError} When `value` is not a number.
 * @throws {@link RangeError} When `value` is not `Infinity` or a positive integer.
 */
export function assertConcurrency({
    functionName,
    name,
    value,
}: {
    functionName: string;
    name: string;
    value: unknown;
}): number | undefined {
    if (value === undefined) return undefined;
    if (typeof value !== "number") {
        throw typeError({
            functionName: functionName,
            name,
            requirement: "a positive finite integer or Infinity",
            received: value,
        });
    }

    if (value === Number.POSITIVE_INFINITY) return value;
    if (!Number.isInteger(value) || value < 1) {
        throw rangeError({
            functionName: functionName,
            name,
            requirement: "a positive finite integer or Infinity",
            received: value,
        });
    }

    return value;
}

/**
 * Returns the first index of a page, `(page - 1) * pageSize`.
 *
 * A product above `Number.MAX_SAFE_INTEGER` is rounded or `Infinity`, so a
 * page that far out could not report an accurate offset.
 *
 * @param page - An integer of at least 1.
 * @param pageSize - A positive integer.
 * @throws {@link RangeError} When the offset is not a safe integer.
 */
export function readPageOffset({
    functionName,
    page,
    pageSize,
}: {
    functionName: string;
    page: number;
    pageSize: number;
}): number {
    const offset = (page - 1) * pageSize;
    if (!Number.isSafeInteger(offset)) {
        throw rangeError({
            functionName,
            name: "page",
            requirement:
                "small enough that (page - 1) * pageSize is a safe integer",
            received: page,
        });
    }

    return offset;
}
