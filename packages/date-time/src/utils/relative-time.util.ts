import type { TimeUnitType } from "../types/time.type.js";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import { differenceInInstantUnit } from "./arithmetic.util.js";

/**
 * A signed relative-time value. Negative means the past.
 */
type ChosenRelativeTimeType = {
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
 */
export function chooseRelativeTime({
    laterEpoch,
    earlierEpoch,
    timeZone,
    unit,
}: {
    laterEpoch: number;
    earlierEpoch: number;
    timeZone: string;
    unit: TimeUnitType | "auto";
}): ChosenRelativeTimeType {
    if (unit !== "auto") {
        return {
            value: differenceInInstantUnit({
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
        laterEpoch,
        earlierEpoch,
        unit: "month",
        timeZone,
        rounding: "round",
    });
    if (Math.abs(months) < 11) return { value: months, unit: "month" };

    return {
        value: differenceInInstantUnit({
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
 * @returns The nearest integer, with a half moving away from zero, and never `-0`.
 */
function roundHalfAway(value: number): number {
    return Math.sign(value) * Math.round(Math.abs(value)) + 0;
}
