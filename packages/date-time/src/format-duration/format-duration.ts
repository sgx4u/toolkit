import {
    durationFieldNames,
    readDuration,
    type DurationFieldNameType,
} from "../utils/duration.util.js";
import { durationToMilliseconds } from "../duration-to-milliseconds/duration-to-milliseconds.js";
import { assertLocale } from "../utils/locale.util.js";
import { rangeError } from "../utils/error.util.js";
import { formatClockText } from "../utils/duration-text.util.js";
import type { FormatDurationArgumentsType } from "./format-duration.type.js";

const singularUnit: Readonly<Record<DurationFieldNameType, string>> = {
    years: "year",
    months: "month",
    weeks: "week",
    days: "day",
    hours: "hour",
    minutes: "minute",
    seconds: "second",
    milliseconds: "millisecond",
};

/**
 * Formats a duration as text such as `1 hour, 30 minutes`.
 *
 * Uses `Intl.DurationFormat` when the runtime has it. Otherwise each unit
 * is formatted with `Intl.NumberFormat` and joined with `Intl.ListFormat`.
 * `"digital"` is the clock text of `formatDurationAsClock` in every runtime
 * and locale: ASCII digits and `:`, hours padded to two digits, and
 * milliseconds only when there are some. A duration with years or months
 * has no clock text.
 *
 * @returns The localized text, or `undefined` when `duration` is not usable, or is `"digital"` with years or months.
 * @throws {@link RangeError} When `style` is invalid.
 * @example
 * formatDuration({ duration: { hours: 1, minutes: 30 }, locale: "en" }); // "1 hour, 30 minutes"
 */
export function formatDuration({
    duration,
    style = "long",
    locale,
}: FormatDurationArgumentsType): string | undefined {
    if (
        style !== "long" &&
        style !== "short" &&
        style !== "narrow" &&
        style !== "digital"
    ) {
        throw rangeError({
            functionName: "formatDuration",
            argumentName: "style",
            requirement: `"long", "short", "narrow", or "digital"`,
            value: style,
        });
    }

    assertLocale({ functionName: "formatDuration", locale });
    const checked = readDuration(duration);
    if (checked === undefined) return undefined;
    if (style === "digital") {
        if ((checked.years ?? 0) !== 0 || (checked.months ?? 0) !== 0) {
            return undefined;
        }

        return formatClockText({
            duration: checked,
            alwaysShowHours: true,
            showMilliseconds:
                (durationToMilliseconds({ duration: checked }) as number) %
                    1_000 !==
                0,
        });
    }

    const DurationFormat = (
        Intl as unknown as {
            DurationFormat?: new (
                locales?: string | readonly string[],
                formatOptions?: { style?: string },
            ) => { format: (value: typeof checked) => string };
        }
    ).DurationFormat;
    if (DurationFormat !== undefined) {
        try {
            return new DurationFormat(locale, { style }).format(checked);
        } catch {
            // The runtime cannot format this locale; the units below can.
        }
    }

    const parts: string[] = [];
    for (const fieldName of durationFieldNames) {
        const fieldValue = checked[fieldName];
        if (fieldValue === undefined || fieldValue === 0) {
            continue;
        }

        const unit = singularUnit[fieldName];
        parts.push(
            new Intl.NumberFormat(locale, {
                style: "unit",
                unit,
                unitDisplay: style,
            }).format(fieldValue),
        );
    }

    if (parts.length === 0) {
        return new Intl.NumberFormat(locale, {
            style: "unit",
            unit: "second",
            unitDisplay: style,
        }).format(0);
    }

    return new Intl.ListFormat(locale, { type: "unit", style }).format(parts);
}
