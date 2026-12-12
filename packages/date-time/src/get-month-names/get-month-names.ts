import { rangeError } from "../utils/error.util.js";
import { assertLocale } from "../utils/locale.util.js";
import type { GetMonthNamesArgumentsType } from "./get-month-names.type.js";

/**
 * Returns the 12 month names, January first.
 *
 * The names come from `Intl` for a fixed UTC reference year, so the result
 * does not depend on the system zone. `context` chooses the standalone name
 * or the name used inside a date.
 *
 * @throws {@link RangeError} When `width`, `context`, or `locale` is not a known value.
 * @example
 * getMonthNames({ locale: "en-US" })[0]; // "January"
 */
export function getMonthNames(
    getMonthNamesArguments: GetMonthNamesArgumentsType = {},
): string[] {
    const width = getMonthNamesArguments.width ?? "long";
    const context = getMonthNamesArguments.context ?? "standalone";
    if (width !== "long" && width !== "short" && width !== "narrow") {
        throw rangeError({
            functionName: "getMonthNames",
            argumentName: "width",
            requirement: `"long", "short", or "narrow"`,
            value: width,
        });
    }
    if (context !== "format" && context !== "standalone") {
        throw rangeError({
            functionName: "getMonthNames",
            argumentName: "context",
            requirement: `"format" or "standalone"`,
            value: context,
        });
    }

    assertLocale({
        locale: getMonthNamesArguments.locale,
        functionName: "getMonthNames",
    });
    const formatter = new Intl.DateTimeFormat(getMonthNamesArguments.locale, {
        ...(context === "format" ? { day: "numeric" } : {}),
        month: width,
        calendar: "gregory",
        timeZone: "UTC",
    });
    const names: string[] = [];
    for (let month = 0; month < 12; month += 1) {
        names.push(
            monthName({
                functionName: "getMonthNames",
                formatter,
                context,
                date: new Date(Date.UTC(2000, month, 15)),
            }),
        );
    }

    return names;
}

/** The month name for one reference date. */
function monthName({
    formatter,
    context,
    date,
    functionName,
}: {
    functionName: string;
    formatter: Intl.DateTimeFormat;
    context: "format" | "standalone";
    date: Date;
}): string {
    if (context === "standalone") {
        return formatter.format(date);
    }

    const monthPart = formatter
        .formatToParts(date)
        .find((part) => part.type === "month");
    if (monthPart === undefined) {
        throw new TypeError(
            `${functionName}: expected Intl to return a month name for context "${context}", but received undefined.`,
        );
    }

    return monthPart.value;
}
