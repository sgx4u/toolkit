import { readDateInput } from "../utils/date-input.util.js";
import type { IsSameInstantArgumentsType } from "./is-same-instant.type.js";
import { assertOptionalTimeZone } from "../utils/time-zone.util.js";

/**
 * Reports whether two values are the same millisecond.
 *
 * @returns `true` when both values are real dates at the same millisecond.
 *   Either value not being a real date returns `false`.
 * @throws {@link RangeError} When `timeZone` is not usable.
 * @example
 * isSameInstant({ first: "2024-01-01T00:00:00Z", second: 0 }); // false
 */
export function isSameInstant({
    first,
    second,
    timeZone,
}: IsSameInstantArgumentsType): boolean {
    const zone = assertOptionalTimeZone({
        functionName: "isSameInstant",
        timeZone,
    });
    const firstInstant = readDateInput({
        functionName: "isSameInstant",
        value: first,
        timeZone: zone,
    });
    const secondInstant = readDateInput({
        functionName: "isSameInstant",
        value: second,
        timeZone: zone,
    });
    if (firstInstant === undefined || secondInstant === undefined) return false;

    return firstInstant.getTime() === secondInstant.getTime();
}
