import { readDateInput } from "./date-input.util.js";
import { assertOptionalTimeZone } from "./time-zone.util.js";

/**
 * Finds the candidate nearest to a target.
 *
 * On a tie the earlier candidate wins. Equal instants keep the first index.
 *
 * @returns The index and the date. The index is `-1` for an empty list. `undefined` when a value is not a real date.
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
    const dates = readDateList({ values: candidates, timeZone, functionName });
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
 * @returns A new date, or `undefined` when the list is empty, is not an array, or holds a value that is not a real date.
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

/** @returns New dates in input order, or `undefined` when one is not usable. */
export function readDateList({
    values,
    timeZone,
    functionName,
}: {
    functionName: string;
    values: unknown;
    timeZone: string | undefined;
}): Date[] | undefined {
    const zone = assertOptionalTimeZone({ functionName, timeZone });
    if (!Array.isArray(values)) return undefined;

    const dates: Date[] = [];
    for (const value of values) {
        const date = readDateInput({ functionName, value, timeZone: zone });
        if (date === undefined) return undefined;

        dates.push(date);
    }

    return dates;
}
