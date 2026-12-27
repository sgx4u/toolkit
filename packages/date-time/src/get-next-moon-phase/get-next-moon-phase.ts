import { toDate } from "../to-date/to-date.js";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import type { PrincipalMoonPhaseType } from "../types/astronomy.type.js";
import type { DateInputType } from "../types/date-input.type.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import type {
    GetNextMoonPhaseArgumentsType,
    NextMoonPhaseType,
} from "./get-next-moon-phase.type.js";
import { getMoonElongation } from "../utils/moon.util.js";

/** Milliseconds the moon needs on average to gain one degree on the sun. */
const millisecondsPerDegree = /* @__PURE__ */ (() =>
    (29.530588853 * MILLISECONDS_PER_DAY) / 360)();

const phaseAngles: Record<PrincipalMoonPhaseType, number> = {
    "new-moon": 0,
    "first-quarter": 90,
    "full-moon": 180,
    "last-quarter": 270,
};

/**
 * Returns the next new moon, first quarter, full moon or last quarter after an
 * instant.
 *
 * The call takes the date itself or one arguments object. The phase is always
 * more than a second after `date`: one closer than that counts as the phase at
 * `date` and is skipped. So passing the `date` of a result back gives the one
 * after it, which is how to list the phases of a month or a year. Between the
 * years 1900 and 2100 the instant is within about ten minutes of the
 * published one. Format it in the time zone of the reader, because the same
 * full moon falls on different days in different places. A date that is not a
 * real date, or a phase outside the range of `Date`, gives `undefined`. The
 * input is not mutated.
 * A date-only string is midnight in the system time zone.
 *
 * @example
 * getNextMoonPhase({ date: "2026-08-01T00:00:00Z", phase: "new-moon" })?.date // Date 2026-08-12T17:37
 * getNextMoonPhase("2026-08-13T00:00:00Z")?.name // "first-quarter"
 * @see {@link getMoonPhase} Returns the phase at an instant.
 */
export function getNextMoonPhase(
    input: DateInputType | GetNextMoonPhaseArgumentsType,
): NextMoonPhaseType | undefined {
    const { date, phase }: GetNextMoonPhaseArgumentsType = isArgumentsObject(
        input,
    )
        ? input
        : { date: input };
    const start = toDate(date)?.getTime();
    if (start === undefined) return undefined;

    const names =
        phase === undefined
            ? (Object.keys(phaseAngles) as PrincipalMoonPhaseType[])
            : [phase];
    const [next] = names
        .map((name) => ({
            name,
            date: findPhase({ start, angle: phaseAngles[name] }),
        }))
        // A phase past the end of `Date` is an Invalid Date, which cannot be sorted.
        .filter((found) => !Number.isNaN(found.date.getTime()))
        .sort((left, right) => left.date.getTime() - right.date.getTime());

    return next;
}

/** The first instant after `start` at which the moon is `angle` degrees ahead of the sun. */
function findPhase({ start, angle }: { start: number; angle: number }): Date {
    const distance = (angle - getMoonElongation(start) + 360) % 360;
    const found = refinePhase({
        guess: start + distance * millisecondsPerDegree,
        angle,
    });
    // Within a second, `start` is this phase itself: an earlier result passed back.
    if (found - start > 1000) return new Date(found);

    return new Date(
        refinePhase({ guess: found + 360 * millisecondsPerDegree, angle }),
    );
}

/** Moves `guess` until the moon is `angle` degrees ahead of the sun. */
function refinePhase({
    guess,
    angle,
}: {
    guess: number;
    angle: number;
}): number {
    let timestamp = guess;
    // Each step leaves at most a fifth of the error, so 12 reach a millisecond.
    for (let step = 0; step < 12; step += 1) {
        const error =
            ((getMoonElongation(timestamp) - angle + 540) % 360) - 180;
        timestamp -= error * millisecondsPerDegree;
    }

    return timestamp;
}
