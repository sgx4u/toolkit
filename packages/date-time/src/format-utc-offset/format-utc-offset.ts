import { rangeError } from "../utils/error.util.js";
import { formatOffsetText } from "../utils/offset-text.util.js";
import type { FormatUTCOffsetArgumentsType } from "./format-utc-offset.type.js";

/**
 * Formats a UTC offset in minutes.
 *
 * The offset is rounded to the nearest whole minute. Zero is `+00:00`
 * unless `useZForZero` is true. `short` writes `+5:30`, and `+5` when the
 * minutes are zero.
 *
 * @returns The offset text, or `undefined` when `offsetMinutes` is not a finite number or rounds to 24 hours or more either way.
 * @throws {@link RangeError} When `style` is not one of the three styles.
 * @example
 * formatUTCOffset({ offsetMinutes: 330 }); // "+05:30"
 */
export function formatUTCOffset({
    offsetMinutes,
    style = "extended",
    useZForZero,
}: FormatUTCOffsetArgumentsType): string | undefined {
    if (style !== "extended" && style !== "basic" && style !== "short") {
        throw rangeError({
            functionName: "formatUTCOffset",
            argumentName: "style",
            requirement: `"extended", "basic", or "short"`,
            value: style,
        });
    }

    if (typeof offsetMinutes !== "number" || !Number.isFinite(offsetMinutes)) {
        return undefined;
    }

    const rounded = Math.round(offsetMinutes);
    if (Math.abs(rounded) >= 24 * 60) return undefined;

    return formatOffsetText({
        offsetMinutes: rounded,
        style,
        useZuluForZero: useZForZero === true,
    });
}
