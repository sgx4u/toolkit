import { cachedDateTimeFormat } from "./date-time-format-cache.util.js";

/** The widths of a month name. */
export type MonthNameWidthType = "long" | "short" | "narrow";

/**
 * Builds the function that names the month of an instant.
 *
 * A locale that writes only a number inside a date, such as `ja`, uses the
 * standalone name.
 *
 * @returns The namer, or `undefined` when `Intl` rejects the locale or the zone.
 */
export function createMonthNamer({
    locale,
    timeZone,
    width,
    context,
}: {
    locale: string | readonly string[] | undefined;
    timeZone: string;
    width: MonthNameWidthType;
    context: "format" | "standalone";
}): ((instant: number) => string) | undefined {
    const options = { month: width, calendar: "gregory", timeZone } as const;
    let standalone: Intl.DateTimeFormat | undefined;
    // Built on first use, because most names inside a date never need it.
    const standaloneName = (instant: number): string => {
        standalone ??= cachedDateTimeFormat({ locale, options });

        return standalone?.format(instant) ?? "";
    };
    if (context === "standalone") {
        return cachedDateTimeFormat({ locale, options }) === undefined
            ? undefined
            : standaloneName;
    }

    const inDate = cachedDateTimeFormat({
        locale,
        options: { ...options, day: "numeric" },
    });
    if (inDate === undefined) return undefined;

    return (instant) => {
        const name = (
            inDate
                .formatToParts(instant)
                .find(
                    (part) => part.type === "month",
                ) as Intl.DateTimeFormatPart
        ).value;

        // A number is not a name.
        return /^\p{Nd}+$/u.test(name) ? standaloneName(instant) : name;
    };
}
