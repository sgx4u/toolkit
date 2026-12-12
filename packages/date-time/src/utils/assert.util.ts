import { rangeError, typeError } from "./error.util.js";

/**
 * @param argumentName - The parameter name, without backticks.
 * @param minimum - The smallest allowed integer.
 * @param maximum - The largest allowed integer.
 * @throws {@link TypeError} When `value` is not a number.
 * @throws {@link RangeError} When `value` is outside the range or not an integer.
 */
export function assertIntegerInRange({
    functionName,
    value,
    argumentName,
    minimum,
    maximum,
}: {
    value: unknown;
    argumentName: string;
    minimum: number;
    maximum: number;
    functionName: string;
}): number {
    const integerValue = assertInteger({
        functionName,
        value,
        argumentName,
    });
    if (integerValue < minimum || integerValue > maximum) {
        throw rangeError({
            functionName,

            argumentName,
            requirement: `an integer from ${String(minimum)} to ${String(maximum)}`,
            value: integerValue,
        });
    }

    return integerValue;
}

/**
 * @param argumentName - The parameter name, without backticks.
 * @throws {@link TypeError} When `value` is not a number.
 * @throws {@link RangeError} When `value` is not a finite integer.
 */
export function assertInteger({
    functionName,
    value,
    argumentName,
}: {
    value: unknown;
    argumentName: string;
    functionName: string;
}): number {
    const numberValue = assertFiniteNumber({
        functionName,
        value,
        argumentName,
    });
    if (!Number.isInteger(numberValue)) {
        throw rangeError({
            functionName,

            argumentName,
            requirement: "an integer",
            value: numberValue,
        });
    }

    return numberValue;
}

/**
 * @param argumentName - The parameter name, without backticks.
 * @throws {@link TypeError} When `value` is not a number.
 * @throws {@link RangeError} When `value` is `NaN` or an infinity.
 */
function assertFiniteNumber({
    functionName,
    value,
    argumentName,
}: {
    value: unknown;
    argumentName: string;
    functionName: string;
}): number {
    if (typeof value !== "number") {
        throw typeError({
            functionName,

            argumentName,
            requirement: "a number",
            value,
        });
    }

    if (!Number.isFinite(value)) {
        throw rangeError({
            functionName,

            argumentName,
            requirement: "a finite number",
            value,
        });
    }

    return value;
}
