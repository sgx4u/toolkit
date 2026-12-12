import type { TimeUnitType } from "../types/time.type.js";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import { differenceInInstantUnit } from "./arithmetic.util.js";

/**
 * A signed relative-time value. Negative means the past.
 */
export type ChosenRelativeTimeType = {
    value: number;
    unit: TimeUnitType;
};

/**
 * Chooses a relative-time unit from the elapsed time.
 *
 * Under 45 seconds uses seconds, under 45 minutes uses minutes, under 22
 * hours uses hours, under 26 days uses days, under 11 calendar months uses
 * months, and otherwise years. Weeks are never chosen. The value is
 * rounded half away from zero.
 *
 * @param unit - `"auto"` or a fixed unit.
 */
export function chooseRelativeTime(
    chooseArguments: Parameters<typeof pickRelativeTime>[0],
): ChosenRelativeTimeType {
    const chosen = pickRelativeTime(chooseArguments);
    return chosen.value === 0 ? { ...chosen, value: 0 } : chosen;
}

function pickRelativeTime({
    laterEpoch,
    earlierEpoch,
    timeZone,
    unit,
    functionName,
}: {
    functionName: string;
    laterEpoch: number;
    earlierEpoch: number;
    timeZone: string;
    unit: TimeUnitType | "auto";
}): ChosenRelativeTimeType {
    if (unit !== "auto") {
        return {
            value: differenceInInstantUnit({
                functionName: functionName,
                laterEpoch,
                earlierEpoch,
                unit,
                timeZone,
                rounding: "round",
            }),
            unit,
        };
    }

    const elapsed = laterEpoch - earlierEpoch;
    const absolute = Math.abs(elapsed);
    if (absolute < 45_000) {
        return { value: roundHalfAway(elapsed / 1_000), unit: "second" };
    }

    if (absolute < 45 * 60_000) {
        return { value: roundHalfAway(elapsed / 60_000), unit: "minute" };
    }

    if (absolute < 22 * 3_600_000) {
        return { value: roundHalfAway(elapsed / 3_600_000), unit: "hour" };
    }

    if (absolute < 26 * MILLISECONDS_PER_DAY) {
        return {
            value: roundHalfAway(elapsed / MILLISECONDS_PER_DAY),
            unit: "day",
        };
    }

    const months = differenceInInstantUnit({
        functionName: functionName,
        laterEpoch,
        earlierEpoch,
        unit: "month",
        timeZone,
        rounding: "round",
    });
    if (Math.abs(months) < 11) return { value: months, unit: "month" };

    return {
        value: differenceInInstantUnit({
            functionName: functionName,
            laterEpoch,
            earlierEpoch,
            unit: "year",
            timeZone,
            rounding: "round",
        }),
        unit: "year",
    };
}

/**
 * @param value - A signed number.
 * @returns The nearest integer, with a half moving away from zero.
 */
function roundHalfAway(value: number): number {
    const sign = Math.sign(value);
    const absolute = Math.abs(value);
    return sign * Math.round(absolute);
}
