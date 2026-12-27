import { toDate } from "../to-date/to-date.js";
import type { DateInputType } from "../types/date-input.type.js";
import type {
    MoonPhaseType,
    MoonPhaseNameType,
} from "../types/astronomy.type.js";
import { radians } from "../utils/angle.util.js";
import { getMoonElongation } from "../utils/moon.util.js";

const phaseNames: readonly MoonPhaseNameType[] = [
    "new-moon",
    "waxing-crescent",
    "first-quarter",
    "waxing-gibbous",
    "full-moon",
    "waning-gibbous",
    "last-quarter",
    "waning-crescent",
];

/**
 * Returns the moon phase at an instant.
 *
 * The phase comes from the positions of the moon and the sun, so between the
 * years 1900 and 2100 it is within about ten minutes of the published times.
 * The eight names split the cycle into equal parts centred on the four
 * principal phases, so `"full-moon"` covers about four days. A `Date` or a
 * timestamp is the instant it is. A date-only string such as `"2026-11-26"` is
 * midnight in the system time zone, so it is a different instant on a machine
 * in another zone. A value that is not a real date gives `undefined`. The
 * input is not mutated.
 *
 * @returns The place in the cycle, the lit share of the disc and the phase name, or `undefined` when `date` is not usable.
 * @example
 * getMoonPhase("2000-01-21T04:40:00Z")?.name // "full-moon"
 * getMoonPhase("2024-04-08T18:21:00Z")?.name // "new-moon"
 * getMoonPhase("nope") // undefined
 * @see {@link getNextMoonPhase} Returns when the next full moon or other principal phase is.
 */
export function getMoonPhase(date: DateInputType): MoonPhaseType | undefined {
    const instant = toDate(date);
    if (instant === undefined) return undefined;

    const elongation = getMoonElongation(instant.getTime());
    const fraction = elongation / 360;
    const index = Math.floor(((fraction + 1 / 16) % 1) * 8);

    return {
        fraction,
        illumination: (1 - Math.cos(radians(elongation))) / 2,
        name: phaseNames[index] as MoonPhaseNameType,
    };
}
