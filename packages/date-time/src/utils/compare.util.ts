import type { DateInputType } from "../types/date-input.type.js";
import { readDateInput } from "./date-input.util.js";
import { isUsableTimeZoneOption } from "./time-zone.util.js";

/**
 * Finds the candidate nearest to a target.
 *
 * On a tie the earlier candidate wins. Equal instants keep the first index.
 *
 * @returns The index and the date. The index is `-1` for an empty list. `undefined` when a value is not a real date or `timeZone` is not usable.
 */
export function closestDate({
    target,
    candidates,
    timeZone,
}: {
    target: DateInputType;
    candidates: readonly DateInputType[];
    timeZone: string | undefined;
}): { index: number; date?: Date } | undefined {
    const dates = readDateList({
        values: candidates,
        timeZone,
    });
    const targetTime = readDateInput({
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
 * The earliest or latest date in a list.
 *
 * @returns A new date, or `undefined` when the list is empty, holds a value that is not a real date, or `timeZone` is not usable.
 */
export function extremeDate({
    dates,
    direction,
    timeZone,
}: {
    dates: readonly DateInputType[];
    direction: "earliest" | "latest";
    timeZone: string | undefined;
}): Date | undefined {
    let chosen: Date | undefined;
    for (const date of readDateList({
        values: dates,
        timeZone,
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
 * Dates of a list, as new `Date` objects.
 *
 * @returns New dates in input order, or `undefined` when one value is not usable or `timeZone` is not usable.
 */
export function readDateList({
    values,
    timeZone,
}: {
    values: readonly DateInputType[];
    timeZone: string | undefined;
}): Date[] | undefined {
    if (!isUsableTimeZoneOption(timeZone)) return undefined;

    const dates: Date[] = [];
    for (const value of values) {
        const date = readDateInput({ value, timeZone });
        if (date === undefined) return undefined;

        dates.push(date);
    }

    return dates;
}
