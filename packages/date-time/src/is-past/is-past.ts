import { readDateInput, resolveNow } from "../utils/date-input.util.js";
import type { IsPastArgumentsType } from "./is-past.type.js";
import { assertOptionalTimeZone } from "../utils/time-zone.util.js";

/**
 * Reports whether a date is strictly before now.
 *
 * Equal to `now` returns `false`. A value that is not a real date returns
 * `false`.
 *
 * @throws {@link RangeError} When `timeZone` is not usable.
 * @example
 * isPast({ date: "2020-01-01T00:00:00Z", now: "2026-01-01T00:00:00Z" }); // true
 */
export function isPast({ date, now, timeZone }: IsPastArgumentsType): boolean {
    const zone = assertOptionalTimeZone({ functionName: "isPast", timeZone });
    const instant = readDateInput({
        functionName: "isPast",
        value: date,
        timeZone: zone,
    });
    if (instant === undefined) return false;

    const reference =
        now === undefined
            ? resolveNow()
            : readDateInput({
                  functionName: "isPast",
                  value: now,
                  timeZone: zone,
              });
    if (reference === undefined) return false;

    return instant.getTime() < reference.getTime();
}
