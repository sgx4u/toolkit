import { readDateInput } from "../utils/date-input.util.js";
import type { IsAfterArgumentsType } from "./is-after.type.js";
import { assertOptionalTimeZone } from "../utils/time-zone.util.js";

/**
 * Reports whether `date` is strictly later than `reference`.
 *
 * Equal instants return `false`. A value that is not a real date returns
 * `false`.
 *
 * @throws {@link RangeError} When `timeZone` is not usable.
 * @example
 * isAfter({ date: "2024-01-02T00:00:00Z", reference: "2024-01-01T00:00:00Z" }); // true
 */
export function isAfter({
    date,
    reference,
    timeZone,
}: IsAfterArgumentsType): boolean {
    const zone = assertOptionalTimeZone({ functionName: "isAfter", timeZone });
    const dateInstant = readDateInput({
        functionName: "isAfter",
        value: date,
        timeZone: zone,
    });
    const referenceInstant = readDateInput({
        functionName: "isAfter",
        value: reference,
        timeZone: zone,
    });
    if (dateInstant === undefined || referenceInstant === undefined) {
        return false;
    }

    return dateInstant.getTime() > referenceInstant.getTime();
}
