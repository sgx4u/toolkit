import {
    dateFromInstant,
    readDateInput,
    readNowInput,
} from "../utils/date-input.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type {
    EstimatedCompletionType,
    GetEstimatedCompletionArgumentsType,
} from "./get-estimated-completion.type.js";

/**
 * Estimates when a job finishes from its average rate since `startedAt`.
 *
 * The estimate assumes a steady rate: units per second is `completed`
 * divided by the seconds from `startedAt` to `now`, and the remaining
 * units take that long. For a rate that follows recent speed, pass the
 * start of a recent window as `startedAt` and the units done since then
 * as `completed`. `now` defaults to the current time. When `completed`
 * is at least `total`, remaining time is 0 and `completesAt` is `now`.
 * Nothing completed yet, no time passed, a `total` that is not positive,
 * a negative `completed`, a value that is not a finite number, or a date
 * that is not usable gives `undefined`. `timeZone` only reads a
 * date-only string. The inputs are not mutated, and `completesAt` is a
 * new `Date`.
 *
 * @returns The remaining time, the finish instant, and the rate, or `undefined` when the call has no usable answer.
 * @example
 * getEstimatedCompletion({
 *     startedAt: "2026-01-01T00:00:00Z",
 *     completed: 25,
 *     total: 100,
 *     now: "2026-01-01T00:00:50Z",
 *     timeZone: "UTC",
 * })?.remainingMilliseconds // 150000
 * @example
 * const estimate = getEstimatedCompletion({
 *     startedAt: "2026-01-01T00:00:00Z",
 *     completed: 25,
 *     total: 100,
 *     now: "2026-01-01T00:00:50Z",
 *     timeZone: "UTC",
 * });
 * const remaining =
 *     estimate === undefined
 *         ? undefined
 *         : millisecondsToDuration(estimate.remainingMilliseconds);
 * remaining === undefined
 *     ? undefined
 *     : formatDuration({ duration: remaining, locale: "en" });
 * // "2 minutes, 30 seconds"
 * @see {@link getCountdownParts} Splits the time remaining until a known target.
 * @see {@link formatDuration} Formats a duration as text.
 * @see {@link millisecondsToDuration} Splits remaining milliseconds into duration fields.
 */
export function getEstimatedCompletion(
    getEstimatedCompletionArguments: GetEstimatedCompletionArgumentsType,
): EstimatedCompletionType | undefined {
    const { startedAt, completed, total, now, timeZone } =
        getEstimatedCompletionArguments;
    if (!Number.isFinite(completed) || !Number.isFinite(total)) {
        return undefined;
    }
    if (total <= 0 || completed < 0) return undefined;

    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    const start = readDateInput({ value: startedAt, timeZone: zone });
    const reference = readNowInput({ now, timeZone: zone });
    if (start === undefined || reference === undefined) return undefined;

    const elapsedMilliseconds = reference.getTime() - start.getTime();
    if (completed === 0 || elapsedMilliseconds <= 0) return undefined;

    const unitsPerSecond = completed / (elapsedMilliseconds / 1_000);
    if (!Number.isFinite(unitsPerSecond)) return undefined;

    const remainingMilliseconds =
        completed >= total ? 0 : ((total - completed) / unitsPerSecond) * 1_000;
    const completesAt = dateFromInstant(
        reference.getTime() + remainingMilliseconds,
    );
    if (completesAt === undefined) return undefined;

    return {
        remainingMilliseconds,
        completesAt,
        unitsPerSecond,
    };
}
