import { readDateInput } from "../utils/date-input.util.js";
import type { IsBeforeArgumentsType } from "./is-before.type.js";
import { assertOptionalTimeZone } from "../utils/time-zone.util.js";

/**
 * Reports whether `date` is strictly earlier than `reference`.
 *
 * Equal instants return `false`. A value that is not a real date returns
 * `false`.
 *
 * @throws {@link RangeError} When `timeZone` is not usable.
 * @example
 * isBefore({ date: "2024-01-01T00:00:00Z", reference: "2024-01-02T00:00:00Z" }); // true
 */
export function isBefore({
    date,
    reference,
    timeZone,
}: IsBeforeArgumentsType): boolean {
    const zone = assertOptionalTimeZone({ functionName: "isBefore", timeZone });
    const dateInstant = readDateInput({
        functionName: "isBefore",
        value: date,
        timeZone: zone,
    });
    const referenceInstant = readDateInput({
        functionName: "isBefore",
        value: reference,
        timeZone: zone,
    });
    if (dateInstant === undefined || referenceInstant === undefined) {
        return false;
    }

    return dateInstant.getTime() < referenceInstant.getTime();
}
