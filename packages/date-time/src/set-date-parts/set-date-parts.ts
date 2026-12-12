import { setPartsOnInstant } from "../utils/arithmetic.util.js";
import { readDateInput, dateFromInstant } from "../utils/date-input.util.js";
import { typeError } from "../utils/error.util.js";
import {
    resolveDisambiguation,
    resolveOverflow,
    resolveTimeZone,
} from "../utils/time-zone.util.js";
import { arePartsInRange } from "../utils/validated-parts.util.js";
import type { SetDatePartsArgumentsType } from "./set-date-parts.type.js";

/**
 * Returns a date with some wall-clock fields replaced.
 *
 * Omitted fields stay as they are in `timeZone`. A day that does not exist
 * in the resulting month is clamped, or rejected when `overflow` is
 * `"reject"`.
 *
 * @returns A new `Date`, or `undefined` when `date` or a part is not usable.
 * @throws {@link TypeError} When `parts` is not an object.
 * @throws {@link RangeError} When `overflow` or `disambiguation` is unknown, or `"reject"` hits a missing time.
 * @example
 * setDateParts({ date: "2026-01-15T00:00:00Z", parts: { day: 31 }, timeZone: "UTC" })?.toISOString(); // "2026-01-31T00:00:00.000Z"
 */
export function setDateParts({
    date,
    parts,
    timeZone,
    disambiguation,
    overflow,
}: SetDatePartsArgumentsType): Date | undefined {
    if (parts === null || typeof parts !== "object" || Array.isArray(parts)) {
        throw typeError({
            functionName: "setDateParts",
            argumentName: "parts",
            requirement: "an object of date fields",
            value: parts,
        });
    }

    const zone = resolveTimeZone({ functionName: "setDateParts", timeZone });
    const resolvedDisambiguation = resolveDisambiguation({
        value: disambiguation,
        functionName: "setDateParts",
    });
    const resolvedOverflow = resolveOverflow({
        value: overflow,
        functionName: "setDateParts",
    });
    const resolved = readDateInput({
        functionName: "setDateParts",
        value: date,
        timeZone: zone,
    });
    if (resolved === undefined || !arePartsInRange(parts)) return undefined;

    return dateFromInstant(
        setPartsOnInstant({
            functionName: "setDateParts",
            epochMilliseconds: resolved.getTime(),
            parts,
            timeZone: zone,
            disambiguation: resolvedDisambiguation,
            overflow: resolvedOverflow,
        }),
    );
}
