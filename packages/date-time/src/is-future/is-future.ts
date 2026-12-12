import { readDateInput, resolveNow } from "../utils/date-input.util.js";
import type { IsFutureArgumentsType } from "./is-future.type.js";
import { assertOptionalTimeZone } from "../utils/time-zone.util.js";

/**
 * Reports whether a date is strictly after now.
 *
 * Equal to `now` returns `false`. A value that is not a real date returns
 * `false`.
 *
 * @throws {@link RangeError} When `timeZone` is not usable.
 * @example
 * isFuture({ date: "2027-01-01T00:00:00Z", now: "2026-01-01T00:00:00Z" }); // true
 */
export function isFuture({
    date,
    now,
    timeZone,
}: IsFutureArgumentsType): boolean {
    const zone = assertOptionalTimeZone({ functionName: "isFuture", timeZone });
    const instant = readDateInput({
        functionName: "isFuture",
        value: date,
        timeZone: zone,
    });
    if (instant === undefined) return false;

    const reference =
        now === undefined
            ? resolveNow()
            : readDateInput({
                  functionName: "isFuture",
                  value: now,
                  timeZone: zone,
              });
    if (reference === undefined) return false;

    return instant.getTime() > reference.getTime();
}
