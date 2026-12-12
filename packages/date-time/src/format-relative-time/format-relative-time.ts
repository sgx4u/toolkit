import { readDateInput, resolveNow } from "../utils/date-input.util.js";
import { rangeError } from "../utils/error.util.js";
import { assertLocale } from "../utils/locale.util.js";
import { chooseRelativeTime } from "../utils/relative-time.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import { isTimeUnit } from "../utils/unit.util.js";
import type { FormatRelativeTimeArgumentsType } from "./format-relative-time.type.js";

/**
 * Formats a date as relative time, such as `3 days ago` or `in 2 hours`.
 *
 * The text comes from `Intl.RelativeTimeFormat`.
 *
 * @returns The localized text, or `undefined` when `date` or `now` is not usable.
 * @throws {@link RangeError} When `unit`, `style`, `numeric`, or `locale` is invalid.
 * @example
 * formatRelativeTime({
 *   date: "2026-01-04T00:00:00Z",
 *   now: "2026-01-01T00:00:00Z",
 *   locale: "en",
 * }); // "in 3 days"
 */
export function formatRelativeTime({
    date,
    now,
    unit = "auto",
    style = "long",
    numeric = "auto",
    locale,
}: FormatRelativeTimeArgumentsType): string | undefined {
    if (style !== "long" && style !== "short" && style !== "narrow") {
        throw rangeError({
            functionName: "formatRelativeTime",
            argumentName: "style",
            requirement: `"long", "short", or "narrow"`,
            value: style,
        });
    }

    if (numeric !== "always" && numeric !== "auto") {
        throw rangeError({
            functionName: "formatRelativeTime",
            argumentName: "numeric",
            requirement: `"always" or "auto"`,
            value: numeric,
        });
    }

    if (unit !== "auto" && !isTimeUnit(unit)) {
        throw rangeError({
            functionName: "formatRelativeTime",
            argumentName: "unit",
            requirement: 'a time unit or "auto"',
            value: unit,
        });
    }

    assertLocale({ locale, functionName: "formatRelativeTime" });
    const zone = resolveTimeZone({
        functionName: "formatRelativeTime",
        timeZone: undefined,
    });
    const instant = readDateInput({
        functionName: "formatRelativeTime",
        value: date,
        timeZone: zone,
    });
    if (instant === undefined) return undefined;

    const reference =
        now === undefined
            ? resolveNow()
            : readDateInput({
                  functionName: "formatRelativeTime",
                  value: now,
                  timeZone: zone,
              });
    if (reference === undefined) return undefined;

    const parts = chooseRelativeTime({
        functionName: "formatRelativeTime",
        laterEpoch: instant.getTime(),
        earlierEpoch: reference.getTime(),
        timeZone: zone,
        unit,
    });
    if (parts.unit === "millisecond") {
        return new Intl.NumberFormat(locale, {
            style: "unit",
            unit: "millisecond",
            unitDisplay: style,
        }).format(parts.value);
    }

    return new Intl.RelativeTimeFormat(locale, {
        style,
        numeric,
    }).format(parts.value, parts.unit);
}
