import { rangeError } from "../utils/error.util.js";
import { assertLocale } from "../utils/locale.util.js";
import type { GetMonthNamesArgumentsType } from "./get-month-names.type.js";

/**
 * Returns the 12 month names, January first.
 *
 * The names come from `Intl` for a fixed UTC reference year, so the result
 * does not depend on the system zone. `context` chooses the standalone name
 * or the name used inside a date. A locale that writes only a number inside
 * a date, such as `ja`, uses the standalone name.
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
    const options = {
        month: width,
        calendar: "gregory",
        timeZone: "UTC",
    } as const;
    const standalone = new Intl.DateTimeFormat(
        getMonthNamesArguments.locale,
        options,
    );
    const inDate = new Intl.DateTimeFormat(getMonthNamesArguments.locale, {
        ...options,
        day: "numeric",
    });
    const names: string[] = [];
    for (let month = 0; month < 12; month += 1) {
        const date = new Date(Date.UTC(2000, month, 15));
        const name =
            context === "format"
                ? inDate
                      .formatToParts(date)
                      .find((part) => part.type === "month")
                : undefined;
        // Some locales write only the number inside a date. That is not a name.
        names.push(
            name !== undefined && !/^\p{Nd}+$/u.test(name.value)
                ? name.value
                : standalone.format(date),
        );
    }

    return names;
}
