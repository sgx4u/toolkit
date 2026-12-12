import { readDateInput } from "./date-input.util.js";
import { typeError } from "./error.util.js";
import { assertOptionalTimeZone } from "./time-zone.util.js";

/**
 * Finds the candidate nearest to a target.
 *
 * On a tie the earlier candidate wins. Equal instants keep the first index.
 *
 * @returns The index and the date. The index is `-1` for an empty list. `undefined` when a value is not a real date.
 * @throws {@link TypeError} When `candidates` is not an array.
 * @throws {@link RangeError} When `timeZone` is not usable.
 */
export function closestDate({
    target,
    candidates,
    timeZone,
    functionName,
}: {
    functionName: string;
    target: unknown;
    candidates: unknown;
    timeZone: string | undefined;
}): { index: number; date?: Date } | undefined {
    const dates = readDateList({
        values: candidates,
        argumentName: "candidates",
        timeZone,
        functionName,
    });
    const targetTime = readDateInput({
        functionName,
        value: target,
        timeZone,
    })?.getTime();
    if (dates === undefined || targetTime === undefined) return undefined;

    let match: { index: number; date?: Date } = { index: -1 };
    let bestDistance = Number.POSITIVE_INFINITY;
    for (const [index, date] of dates.entries()) {
        const distance = Math.abs(date.getTime() - targetTime);
        const isEarlierTie =
            distance === bestDistance &&
            match.date !== undefined &&
            date.getTime() < match.date.getTime();
        if (distance < bestDistance || isEarlierTie) {
            match = { index, date };
            bestDistance = distance;
        }
    }

    return match;
}

/**
 * @returns A new date, or `undefined` when the list is empty or holds a value that is not a real date.
 * @throws {@link TypeError} When `dates` is not an array.
 * @throws {@link RangeError} When `timeZone` is not usable.
 */
export function extremeDate({
    dates,
    direction,
    timeZone,
    functionName,
}: {
    functionName: string;
    dates: unknown;
    direction: "earliest" | "latest";
    timeZone: string | undefined;
}): Date | undefined {
    let chosen: Date | undefined;
    for (const date of readDateList({
        values: dates,
        argumentName: "dates",
        timeZone,
        functionName,
    }) ?? []) {
        if (
            chosen === undefined ||
            (direction === "earliest" ? date < chosen : date > chosen)
        ) {
            chosen = date;
        }
    }

    return chosen;
}

/**
 * @param argumentName - The parameter name used in the error.
 * @returns New dates in input order, or `undefined` when one is not usable.
 * @throws {@link TypeError} When `values` is not an array.
 */
export function readDateList({
    values,
    argumentName,
    timeZone,
    functionName,
}: {
    functionName: string;
    values: unknown;
    argumentName: string;
    timeZone: string | undefined;
}): Date[] | undefined {
    const zone = assertOptionalTimeZone({ functionName, timeZone });
    const list = assertDateList({ functionName, argumentName, value: values });

    const dates: Date[] = [];
    for (const value of list) {
        const date = readDateInput({ functionName, value, timeZone: zone });
        if (date === undefined) return undefined;

        dates.push(date);
    }

    return dates;
}

/**
 * @returns The same list.
 * @throws {@link TypeError} When `value` is not an array.
 */
export function assertDateList({
    value,
    argumentName,
    functionName,
}: {
    functionName: string;
    argumentName: string;
    value: unknown;
}): readonly unknown[] {
    if (!Array.isArray(value)) {
        throw typeError({
            functionName,
            argumentName,
            requirement: "an array of dates",
            value,
        });
    }

    return value;
}
