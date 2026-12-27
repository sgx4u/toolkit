import type { DateInputType } from "../types/date-input.type.js";
import type { DurationType } from "../types/duration.type.js";
import { elapsedMilliseconds } from "./arithmetic.util.js";
import { readDateInput } from "./date-input.util.js";
import { fixedLengthMilliseconds, readDuration } from "./duration.util.js";
import { isUsableTimeZoneOption, resolveTimeZone } from "./time-zone.util.js";

/**
 * The length of a duration in milliseconds.
 *
 * Without `relativeTo`, a day is 24 hours and a week is 7 days, and the
 * system zone is not read.
 *
 * @returns The signed length, or `undefined` when the duration, `relativeTo` or the zone is not usable, the length is too large for a number, or months or years are present without `relativeTo`.
 */
export function measureDuration({
    duration,
    relativeTo,
    timeZone,
}: {
    duration: DurationType;
    relativeTo: DateInputType | undefined;
    timeZone: string | undefined;
}): number | undefined {
    const checked = readDuration(duration);
    if (checked === undefined || !isUsableTimeZoneOption(timeZone)) {
        return undefined;
    }

    const length =
        relativeTo === undefined
            ? fixedLength(checked)
            : lengthFrom({ duration: checked, relativeTo, timeZone });

    return Number.isFinite(length) ? length : undefined;
}

/** The length of a duration that has no years or months. */
function fixedLength(duration: DurationType): number | undefined {
    if (duration.years || duration.months) return undefined;

    return fixedLengthMilliseconds(duration);
}

/** The length of a duration that starts at `relativeTo`. */
function lengthFrom({
    duration,
    relativeTo,
    timeZone,
}: {
    duration: DurationType;
    relativeTo: DateInputType;
    timeZone: string | undefined;
}): number | undefined {
    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    const start = readDateInput({ value: relativeTo, timeZone: zone });
    if (start === undefined) return undefined;

    return elapsedMilliseconds({
        epochMilliseconds: start.getTime(),
        duration,
        timeZone: zone,
    });
}
