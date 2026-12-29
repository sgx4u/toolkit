import { durationFieldNames, readDuration } from "../utils/duration.util.js";
import type { DurationFieldNameType } from "../utils/duration.util.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import { isUsableLocale } from "../utils/locale.util.js";
import { formatClockText } from "../utils/duration-text.util.js";
import type { DurationType } from "../types/duration.type.js";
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
 * The call takes the duration itself or one arguments object. An object
 * that has a `duration` field is the arguments object. Uses
 * `Intl.DurationFormat` when the runtime has it and the duration is
 * positive. Otherwise each unit is formatted with `Intl.NumberFormat` and
 * joined with `Intl.ListFormat`, so zero is `0 seconds` and each negative
 * unit has its own sign, such as `-1 day, -2 hours`, in every runtime.
 * `"digital"` is the clock text of `formatDurationAsClock` in every runtime
 * and locale: ASCII digits and `:`, hours padded to two digits, and
 * milliseconds only when there are some. A duration with years or months
 * has no clock text. A duration or `locale` that is not usable is
 * `undefined`.
 *
 * @returns The localized text, or `undefined` when the duration cannot be written.
 * @example
 * formatDuration({ duration: { hours: 1, minutes: 30 }, locale: "en" }) // "1 hour, 30 minutes"
 * formatDuration({
 *     duration: { hours: 1, minutes: 30 },
 *     locale: "en",
 *     style: "short",
 * }) // "1 hr, 30 min"
 * formatDuration({ duration: { hours: -1 }, locale: "en" }) // "-1 hour"
 * formatDuration({ duration: {}, locale: "en" }) // "0 seconds"
 * @see {@link formatDurationCompact} Writes symbols such as `1h 30m`.
 * @see {@link formatDurationAsClock} Writes `HH:mm:ss`.
 * @see {@link formatIsoDuration} Writes an ISO 8601 duration.
 * @see {@link differenceAsDuration} Breaks the distance from `earlier` to `later` into a duration.
 * @see {@link parseDurationText} Parses English duration text.
 * @see {@link getEstimatedCompletion} Estimates remaining time that this function can write.
 */
export function formatDuration(
    input: DurationType | FormatDurationArgumentsType,
): string | undefined {
    const {
        duration,
        style = "long",
        locale,
    }: FormatDurationArgumentsType = isArgumentsObject(input) &&
    "duration" in input
        ? input
        : { duration: input };

    if (!isUsableLocale(locale)) return undefined;

    const checked = readDuration(duration);
    if (checked === undefined) return undefined;
    if (style === "digital") {
        if ((checked.years ?? 0) !== 0 || (checked.months ?? 0) !== 0) {
            return undefined;
        }

        return formatClockText({
            duration: checked,
            alwaysShowHours: true,
            showMilliseconds: "auto",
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
    // Intl.DurationFormat writes an empty string for zero and one sign for a
    // negative duration, so those take the units below in every runtime.
    const values = durationFieldNames.map((name) => checked[name] ?? 0);
    const isPositive =
        values.some((value) => value > 0) &&
        values.every((value) => value >= 0);
    if (DurationFormat !== undefined && isPositive) {
        try {
            return new DurationFormat(locale, { style }).format(checked);
        } catch {
            // It refuses a fraction, such as 1.5 hours; the units below do not.
        }
    }

    const parts: string[] = [];
    for (const fieldName of durationFieldNames) {
        const fieldValue = checked[fieldName];
        if (fieldValue === undefined || fieldValue === 0) {
            continue;
        }

        const unit = singularUnit[fieldName];
        const written = new Intl.NumberFormat(locale, {
            style: "unit",
            unit,
            unitDisplay: style,
        }).formatToParts(fieldValue);
        const text = written.map((part) => part.value).join("");
        const isSignLost =
            fieldValue < 0 && !written.some(({ type }) => type === "minusSign");
        parts.push(isSignLost ? `${minusSignOf(locale)}${text}` : text);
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

/**
 * The minus sign of a locale, with the direction mark it needs. Arabic and
 * Hebrew name one or two of a unit with a word and no number, so `Intl`
 * leaves the sign out.
 */
function minusSignOf(locale: string | readonly string[] | undefined): string {
    const parts = new Intl.NumberFormat(locale).formatToParts(-1);
    const numberIndex = parts.findIndex(({ type }) => type === "integer");

    return parts
        .slice(0, numberIndex)
        .map(({ value }) => value)
        .join("");
}
