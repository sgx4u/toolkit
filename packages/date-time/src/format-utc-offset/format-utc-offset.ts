import { formatOffsetText } from "../utils/offset-text.util.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import type { FormatUtcOffsetArgumentsType } from "./format-utc-offset.type.js";

/**
 * Formats a UTC offset in minutes.
 *
 * The call takes the minutes themselves or one arguments object. The offset
 * is rounded to the nearest whole minute: a half rounds away from zero,
 * `-332.4` is `"-05:32"`, and `119.6` is `"+02:00"`. Zero is `+00:00` unless
 * `useZForZero` is true, in which case it is `Z`. `basic` writes `330` as
 * `"+0530"`. `short` writes `+5:30`, and `+5` when the minutes are zero, so
 * `300` is `"+5"` and `-300` is `"-5"`. A value that is not a finite number,
 * or an offset that rounds to 24 hours or more either way such as `1440` and
 * `1439.6`, gives `undefined`. The input is not mutated.
 *
 * @returns The offset text, or `undefined` when the call cannot produce it.
 * @example
 * formatUtcOffset(330); // "+05:30"
 * formatUtcOffset({ offsetMinutes: 0 }); // "+00:00"
 * formatUtcOffset({ offsetMinutes: 0, useZForZero: true }); // "Z"
 * formatUtcOffset({ offsetMinutes: -90, style: "short" }); // "-1:30"
 * @see {@link parseUtcOffset} Reads offset text into minutes.
 * @see {@link getUtcOffset} Returns the offset of a zone at an instant.
 * @see {@link formatTimeZoneName} Returns the localized zone name.
 */
export function formatUtcOffset(
    input: number | FormatUtcOffsetArgumentsType,
): string | undefined {
    const {
        offsetMinutes,
        style = "extended",
        useZForZero = false,
    }: FormatUtcOffsetArgumentsType = isArgumentsObject(input)
        ? input
        : { offsetMinutes: input };

    if (!Number.isFinite(offsetMinutes)) return undefined;

    const magnitude = Math.round(Math.abs(offsetMinutes));
    if (magnitude >= 24 * 60) return undefined;

    return formatOffsetText({
        offsetMinutes: Math.sign(offsetMinutes) * magnitude,
        style,
        useZuluForZero: useZForZero,
    });
}
