import type { DurationType } from "../types/duration.type.js";
import { typeError } from "../utils/error.util.js";
import { parseISODurationText } from "../utils/duration-text.util.js";

/**
 * Parses an ISO 8601 duration such as `P1Y2M3DT4H5M6.5S`.
 *
 * A fraction is allowed only on the last component, and only on hours,
 * minutes, or seconds. `P`, `PT`, and a `T` with nothing after it return
 * `undefined`. Zero fields are `0`, never `-0`.
 *
 * @returns The duration, or `undefined` when the text does not match.
 * @throws {@link TypeError} When `value` is not a string.
 * @example
 * parseISODuration("PT1H30M"); // { hours: 1, minutes: 30 }
 */
export function parseISODuration(value: string): DurationType | undefined {
    if (typeof value !== "string") {
        throw typeError({
            functionName: "parseISODuration",
            argumentName: "value",
            requirement: "a string",
            value,
        });
    }

    return parseISODurationText(value);
}
