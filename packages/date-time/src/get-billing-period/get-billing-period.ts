import { createDayClock } from "../utils/civil-day.util.js";
import { dateFromInstant, readDateInput } from "../utils/date-input.util.js";
import { isUsableStep, readDuration } from "../utils/duration.util.js";
import { createStepper } from "../utils/interval.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type {
    BillingPeriodType,
    GetBillingPeriodArgumentsType,
} from "./get-billing-period.type.js";

/**
 * Returns the half-open billing period that contains `date`.
 *
 * Every boundary is counted from `anchor`, never from the boundary before it,
 * so a plan that starts on 31 January renews on 28 or 29 February and again
 * on 31 March. `index` is `0` for the first period. A date equal to a
 * boundary belongs to the period that starts there. Hours and smaller units
 * are elapsed time, so a period of `{ hours: 24 }` keeps its length across a
 * clock change, while `{ days: 1 }` keeps the wall time. A date before the
 * anchor, a duration that does not move forward, an unusable date, zone or
 * duration, a period that ends outside the range of `Date`, or an `index` of
 * `2 ** 53` or more gives `undefined`. A date far from the anchor costs no
 * more than a near one. The returned `Date` objects are new, and the inputs
 * are not mutated.
 *
 * @returns The period, or `undefined` when the call has no usable answer.
 * @example
 * getBillingPeriod({
 *     anchor: "2026-01-31T00:00:00Z",
 *     date: "2026-03-15T00:00:00Z",
 *     every: { months: 1 },
 *     timeZone: "UTC",
 * })?.index // 1
 * @see {@link addDuration} Adds a duration, counting months from one date.
 * @see {@link splitInterval} Splits an interval into consecutive pieces of `step`.
 * @see {@link isWithinInterval} Tests an instant against a window.
 * @see {@link getProrationFactor} Measures how much of a period has passed.
 * @see {@link getRotationMember} Finds who is on duty in a rotation of the same periods.
 */
export function getBillingPeriod(
    getBillingPeriodArguments: GetBillingPeriodArgumentsType,
): BillingPeriodType | undefined {
    const { anchor, date, every, timeZone } = getBillingPeriodArguments;
    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    const start = readDateInput({ value: anchor, timeZone: zone });
    const instant = readDateInput({ value: date, timeZone: zone });
    const step = readDuration(every);
    if (
        start === undefined ||
        instant === undefined ||
        step === undefined ||
        !isUsableStep(step)
    ) {
        return undefined;
    }

    const anchorTime = start.getTime();
    const dateTime = instant.getTime();
    if (dateTime < anchorTime) return undefined;

    const stepTo = createStepper({
        start: anchorTime,
        step,
        clock: createDayClock({ timeZone: zone }),
    });

    // A step count past the range of `Date` gives `NaN`, which is not at or
    // before the date either, so both searches treat it as too far.
    let next = 1;
    while (stepTo(next) <= dateTime) {
        // The period index here is too large to count exactly.
        if (next > Number.MAX_SAFE_INTEGER) return undefined;

        next *= 2;
    }

    let index = Math.floor(next / 2);
    while (index + 1 < next) {
        const middle = Math.floor((index + next) / 2);
        if (stepTo(middle) <= dateTime) index = middle;
        else next = middle;
    }

    const end = dateFromInstant(stepTo(next));

    return end === undefined
        ? undefined
        : { start: new Date(stepTo(index)), end, index };
}
