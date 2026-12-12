import type { DatePartsInputType } from "../types/time.type.js";
import { typeError } from "./error.util.js";
import {
    isRealGregorianDay,
    type GregorianPartsType,
} from "./gregorian.util.js";

/** The smallest and largest value of each wall-clock field, except the year. */
const partLimits = {
    month: [1, 12],
    day: [1, 31],
    hour: [0, 23],
    minute: [0, 59],
    second: [0, 59],
    millisecond: [0, 999],
} as const satisfies Record<
    Exclude<keyof DatePartsInputType, "year">,
    readonly [number, number]
>;

/** @returns Every field, checked and filled in, or `undefined` when invalid. */
export function readValidatedParts(
    parts: DatePartsInputType,
): GregorianPartsType | undefined {
    if (!isPartsObject(parts)) return undefined;

    if (!Object.hasOwn(parts, "year") || parts.year === undefined) {
        return undefined;
    }

    if (!arePartsInRange(parts)) return undefined;

    const complete = {
        year: parts.year,
        month: parts.month ?? 1,
        day: parts.day ?? 1,
        hour: parts.hour ?? 0,
        minute: parts.minute ?? 0,
        second: parts.second ?? 0,
        millisecond: parts.millisecond ?? 0,
    };

    return isRealGregorianDay(complete) ? complete : undefined;
}

/** @throws {@link TypeError} When `parts` is not a plain object of fields. */
export function assertPartsObject({
    parts,
    functionName,
}: {
    functionName: string;
    parts: unknown;
}): void {
    if (isPartsObject(parts)) return;

    throw typeError({
        functionName,
        argumentName: "parts",
        requirement: "an object of date fields",
        value: parts,
    });
}

function isPartsObject(parts: unknown): boolean {
    return parts !== null && typeof parts === "object" && !Array.isArray(parts);
}

/**
 * Whether every provided field is a whole number inside its range.
 *
 * The day is checked against 31, not against the length of the month.
 */
export function arePartsInRange(parts: Partial<DatePartsInputType>): boolean {
    if (parts.year !== undefined && !Number.isInteger(parts.year)) return false;

    for (const [name, [minimum, maximum]] of Object.entries(partLimits)) {
        const value = parts[name as keyof typeof partLimits];
        if (value === undefined) continue;
        if (!Number.isInteger(value) || value < minimum || value > maximum) {
            return false;
        }
    }

    return true;
}
