import { rangeError, typeError } from "./error.util.js";

/**
 * Guards a locale passed by a caller or by `createDateTime`.
 *
 * An omitted locale uses the runtime default and does not throw.
 *
 * @param locale - A BCP 47 tag, a list of tags, or `undefined`.
 * @param parameterPath - The parameter or option path, such as `locale` or
 * `config.locale`.
 * @throws {@link TypeError} When `locale` is not a string or a list of strings.
 * @throws {@link RangeError} When a tag is not a BCP 47 language tag.
 */
export function assertLocale({
    functionName,
    locale,

    parameterPath = "locale",
}: {
    locale: string | readonly string[] | undefined;
    functionName: string;
    parameterPath?: string | undefined;
}): void {
    if (locale === undefined) return;
    if (typeof locale === "string") {
        assertLocaleTag({ tag: locale, functionName, parameterPath });
        return;
    }

    if (!Array.isArray(locale) || locale.length === 0) {
        throw typeError({
            functionName,

            argumentName: parameterPath,
            requirement: "a BCP 47 language tag or a list of tags",
            value: locale,
        });
    }

    for (let index = 0; index < locale.length; index += 1) {
        const tag = locale[index];
        if (typeof tag !== "string") {
            throw typeError({
                functionName,

                argumentName: `${parameterPath}[${String(index)}]`,
                requirement: "a BCP 47 language tag",
                value: tag,
            });
        }

        assertLocaleTag({
            tag,
            functionName,
            parameterPath: `${parameterPath}[${String(index)}]`,
        });
    }
}

/**
 * @param tag - One BCP 47 tag.
 * @throws {@link RangeError} When `Intl` rejects the tag.
 */
function assertLocaleTag({
    tag,
    functionName,
    parameterPath,
}: {
    tag: string;
    functionName: string;
    parameterPath: string;
}): void {
    if (tag === "") {
        throw rangeError({
            functionName,

            argumentName: parameterPath,
            requirement: "a BCP 47 language tag",
            value: tag,
        });
    }

    try {
        Intl.getCanonicalLocales(tag);
    } catch {
        throw rangeError({
            functionName,

            argumentName: parameterPath,
            requirement: "a BCP 47 language tag",
            value: tag,
        });
    }
}

const dateTimeStyles = ["full", "long", "medium", "short"] as const;
const hourCycles = ["h11", "h12", "h23", "h24"] as const;

/**
 * Guards the `Intl` style options of `formatDateWithStyle` and
 * `formatDateRange` before `Intl` sees them.
 *
 * @param options - The options as the caller passed them.
 * @throws {@link TypeError} When an option is not a string.
 * @throws {@link RangeError} When an option is not a value `Intl` knows.
 */
export function assertDateTimeStyleOptions({
    functionName,
    options,
}: {
    functionName: string;
    options: {
        dateStyle?: unknown;
        timeStyle?: unknown;
        hourCycle?: unknown;
        calendar?: unknown;
        numberingSystem?: unknown;
    };
}): void {
    assertOneOf({
        functionName,
        argumentName: "dateStyle",
        value: options.dateStyle,
        allowed: dateTimeStyles,
    });
    assertOneOf({
        functionName,
        argumentName: "timeStyle",
        value: options.timeStyle,
        allowed: dateTimeStyles,
    });
    assertOneOf({
        functionName,
        argumentName: "hourCycle",
        value: options.hourCycle,
        allowed: hourCycles,
    });
    assertIntlKeyword({
        functionName,
        argumentName: "calendar",
        value: options.calendar,
        keyword: "ca",
        valueKind: "calendar",
    });
    assertIntlKeyword({
        functionName,
        argumentName: "numberingSystem",
        value: options.numberingSystem,
        keyword: "nu",
        valueKind: "numberingSystem",
    });
}

function assertOneOf({
    functionName,
    argumentName,
    value,
    allowed,
}: {
    functionName: string;
    argumentName: string;
    value: unknown;
    allowed: readonly string[];
}): void {
    if (value === undefined) return;

    const requirement = allowed.map((name) => `"${name}"`).join(", ");
    if (typeof value !== "string") {
        throw typeError({
            functionName,
            argumentName,
            requirement: `one of ${requirement}`,
            value,
        });
    }

    if (!allowed.includes(value)) {
        throw rangeError({
            functionName,
            argumentName,
            requirement: `one of ${requirement}`,
            value,
        });
    }
}

function assertIntlKeyword({
    functionName,
    argumentName,
    value,
    keyword,
    valueKind,
}: {
    functionName: string;
    argumentName: string;
    value: unknown;
    keyword: "ca" | "nu";
    valueKind: "calendar" | "numberingSystem";
}): void {
    if (value === undefined) return;

    const requirement = `a supported ${valueKind}`;
    if (typeof value !== "string") {
        throw typeError({ functionName, argumentName, requirement, value });
    }

    let canonical: string | undefined;
    try {
        canonical = Intl.getCanonicalLocales(
            `und-u-${keyword}-${value}`,
        )[0]?.split(`-u-${keyword}-`)[1];
    } catch {
        canonical = undefined;
    }

    if (
        canonical === undefined ||
        !Intl.supportedValuesOf(valueKind).includes(canonical)
    ) {
        throw rangeError({ functionName, argumentName, requirement, value });
    }
}

/**
 * The `Intl` formatter behind `formatDateWithStyle` and `formatDateRange`.
 *
 * When neither style is set, `dateStyle` is `"medium"`. The calendar is
 * Gregorian unless the caller names another.
 *
 * @throws {@link TypeError} When an option has the wrong type.
 * @throws {@link RangeError} When the locale or an option is not a value `Intl` knows.
 */
export function createStyledFormatter({
    functionName,
    timeZone,
    locale,
    timeStyle,
    dateStyle,
    calendar,
    numberingSystem,
    hourCycle,
}: {
    functionName: string;
    timeZone: string;
    locale: string | readonly string[] | undefined;
    timeStyle: Intl.DateTimeFormatOptions["timeStyle"];
    dateStyle: Intl.DateTimeFormatOptions["dateStyle"];
    calendar: string | undefined;
    numberingSystem: string | undefined;
    hourCycle: Intl.DateTimeFormatOptions["hourCycle"];
}): Intl.DateTimeFormat {
    assertLocale({ locale, functionName });
    assertDateTimeStyleOptions({
        functionName,
        options: { dateStyle, timeStyle, hourCycle, calendar, numberingSystem },
    });
    const formatOptions: Intl.DateTimeFormatOptions = {
        timeZone,
        calendar: calendar ?? "gregory",
    };
    if (timeStyle !== undefined) formatOptions.timeStyle = timeStyle;
    if (dateStyle !== undefined) {
        formatOptions.dateStyle = dateStyle;
    } else if (timeStyle === undefined) {
        formatOptions.dateStyle = "medium";
    }

    if (numberingSystem !== undefined) {
        formatOptions.numberingSystem = numberingSystem;
    }

    if (hourCycle !== undefined) formatOptions.hourCycle = hourCycle;

    return new Intl.DateTimeFormat(locale, formatOptions);
}

/**
 * The numeric date a locale writes, as `Intl` parts, in the Gregorian calendar.
 *
 * The reference day is 26 November 2000, so the parts of the day, month,
 * and year are all different numbers.
 *
 * @returns The parts and the numbering system the locale writes digits in.
 */
export function readNumericDateFormat(
    locale: string | readonly string[] | undefined,
): { parts: Intl.DateTimeFormatPart[]; numberingSystem: string } {
    const formatter = new Intl.DateTimeFormat(locale, {
        timeZone: "UTC",
        calendar: "gregory",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    });

    return {
        parts: formatter.formatToParts(Date.UTC(2000, 10, 26)),
        numberingSystem: formatter.resolvedOptions().numberingSystem,
    };
}
