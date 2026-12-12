import { typeError } from "../utils/error.util.js";
import { parseOffsetText } from "../utils/offset-text.util.js";

/**
 * Parses a UTC offset into minutes.
 *
 * `Z` is zero. `+05:30`, `+0530`, and `+05` are accepted, and so are
 * offsets with seconds, `+05:21:10` and `+052110`, which give a fraction
 * of a minute.
 *
 * @returns Minutes east of UTC, or `undefined` when the text does not match.
 * @throws {@link TypeError} When `value` is not a string.
 * @example
 * parseUtcOffset("+05:30"); // 330
 */
export function parseUtcOffset(value: string): number | undefined {
    if (typeof value !== "string") {
        throw typeError({
            functionName: "parseUtcOffset",
            argumentName: "value",
            requirement: "a string",
            value,
        });
    }

    return parseOffsetText(value);
}
