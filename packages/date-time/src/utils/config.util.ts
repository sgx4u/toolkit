import type { ConfiguredHolidayType } from "../types/configured-holiday.type.js";
import type {
    ArgumentObjectFunctionType,
    BoundFunctionsType,
    DateTimeConfigType,
} from "../types/date-time-config.type.js";
import type { DateInputType } from "../types/date-input.type.js";
import type {
    DisambiguationType,
    OverflowType,
} from "../types/options.type.js";
import type { TimeRangeType, WeekdayType } from "../types/time.type.js";
import { assertIntegerInRange } from "./assert.util.js";
import {
    assertBusinessHours,
    assertWorkingDays,
} from "./business-config.util.js";
import { readConfiguredHolidays } from "./holiday.util.js";
import { isDateValue } from "./date-value.util.js";
import { rangeError, typeError } from "./error.util.js";
import { assertLocale } from "./locale.util.js";
import {
    assertTimeZoneName,
    readSystemTimeZone,
    resolveDisambiguation,
    resolveWeekStartsOn,
} from "./time-zone.util.js";

/**
 * A config object frozen at `createDateTime` time.
 *
 * Only fields the caller set are present. Built-in defaults stay inside
 * each function until a call or a later config supplies them.
 */
export type FrozenDateTimeConfigType = {
    readonly timeZone?: string;
    readonly locale?: string | readonly string[];
    readonly weekStartsOn?: WeekdayType;
    readonly minimumDaysInFirstWeek?: number;
    readonly workingDays?: readonly WeekdayType[];
    readonly businessHours?: readonly TimeRangeType[];
    readonly disambiguation?: DisambiguationType;
    readonly now?: () => Date;
    readonly holidays?: readonly ConfiguredHolidayType[];
    readonly numeric?: "always" | "auto";
    readonly overflow?: OverflowType;
    readonly formatPattern?: string;
    readonly fiscalYearStartMonth?: number;
    readonly fiscalYearLabel?: "start-year" | "end-year";
    readonly relativeTimeStyle?: "long" | "short" | "narrow";
};

/**
 * Copies and checks a config. The caller's object is not frozen or mutated.
 *
 * @param config - Defaults for one instance. Omit it for the built-in defaults.
 * @returns A frozen config.
 * @throws {@link TypeError} When a field has the wrong type.
 * @throws {@link RangeError} When a zone, locale, weekday, or other setting is unusable.
 */
export function freezeDateTimeConfig({
    config,
    functionName,
}: {
    config?: DateTimeConfigType | undefined;
    functionName: string;
}): FrozenDateTimeConfigType {
    if (
        config !== undefined &&
        (typeof config !== "object" || config === null || Array.isArray(config))
    ) {
        throw typeError({
            functionName,
            argumentName: "config",
            requirement: "an object",
            value: config,
        });
    }

    const source: DateTimeConfigType = config ?? {};
    const frozen: {
        -readonly [
            Key in keyof FrozenDateTimeConfigType
        ]: FrozenDateTimeConfigType[Key];
    } = {};

    if (source.timeZone !== undefined) {
        frozen.timeZone = assertTimeZoneName({
            functionName,
            timeZone: source.timeZone,
            argumentName: "config.timeZone",
        });
    }

    if (source.locale !== undefined) {
        assertLocale({
            locale: source.locale,
            functionName,
            parameterPath: "config.locale",
        });
        frozen.locale = Object.freeze(
            typeof source.locale === "string"
                ? source.locale
                : [...source.locale],
        );
    }

    if (source.weekStartsOn !== undefined) {
        frozen.weekStartsOn = resolveWeekStartsOn({
            weekStartsOn: source.weekStartsOn,
            functionName,
            parameterPath: "config.weekStartsOn",
        });
    }

    if (source.minimumDaysInFirstWeek !== undefined) {
        frozen.minimumDaysInFirstWeek = assertIntegerInRange({
            functionName,
            value: source.minimumDaysInFirstWeek,
            argumentName: "config.minimumDaysInFirstWeek",
            minimum: 1,
            maximum: 7,
        });
    }

    if (source.workingDays !== undefined) {
        frozen.workingDays = Object.freeze([
            ...assertWorkingDays({
                workingDays: source.workingDays,
                functionName,
                parameterPath: "config.workingDays",
            }),
        ]);
    }

    if (source.businessHours !== undefined) {
        frozen.businessHours = Object.freeze(
            assertBusinessHours({
                businessHours: source.businessHours,
                functionName,
                parameterPath: "config.businessHours",
            }).map((range) => ({
                ...range,
            })),
        );
    }

    if (source.disambiguation !== undefined) {
        frozen.disambiguation = resolveDisambiguation({
            value: source.disambiguation,
            functionName,
            parameterPath: "config.disambiguation",
        });
    }

    if (source.now !== undefined) {
        if (typeof source.now !== "function") {
            throw typeError({
                functionName,
                argumentName: "config.now",
                requirement: "a function that returns the current date",
                value: source.now,
            });
        }
        frozen.now = source.now;
    }

    if (source.holidays !== undefined) {
        frozen.holidays = Object.freeze(
            assertHolidays({
                holidays: source.holidays,
                timeZone: frozen.timeZone,
                parameterPath: "config.holidays",
                functionName,
            }),
        );
    }

    if (source.numeric !== undefined) {
        frozen.numeric = assertEnum({
            functionName,
            value: source.numeric,
            argumentName: "config.numeric",
            allowed: ["always", "auto"] as const,
        });
    }

    if (source.overflow !== undefined) {
        frozen.overflow = assertEnum({
            functionName,
            value: source.overflow,
            argumentName: "config.overflow",
            allowed: ["constrain", "reject"] as const,
        });
    }

    if (source.formatPattern !== undefined) {
        if (typeof source.formatPattern !== "string") {
            throw typeError({
                functionName,
                argumentName: "config.formatPattern",
                requirement: "a string",
                value: source.formatPattern,
            });
        }
        frozen.formatPattern = source.formatPattern;
    }

    if (source.fiscalYearStartMonth !== undefined) {
        frozen.fiscalYearStartMonth = assertIntegerInRange({
            functionName,
            value: source.fiscalYearStartMonth,
            argumentName: "config.fiscalYearStartMonth",
            minimum: 1,
            maximum: 12,
        });
    }

    if (source.fiscalYearLabel !== undefined) {
        frozen.fiscalYearLabel = assertEnum({
            functionName,
            value: source.fiscalYearLabel,
            argumentName: "config.fiscalYearLabel",
            allowed: ["start-year", "end-year"] as const,
        });
    }

    if (source.relativeTimeStyle !== undefined) {
        frozen.relativeTimeStyle = assertEnum({
            functionName,
            value: source.relativeTimeStyle,
            argumentName: "config.relativeTimeStyle",
            allowed: ["long", "short", "narrow"] as const,
        });
    }

    return Object.freeze(frozen);
}

/**
 * Fills omitted call fields from a frozen config.
 *
 * A call field set to `undefined` does not erase the config value.
 * The configured clock runs only when the function reads `now`.
 *
 * @param extras - More defaults, for a field whose config name differs.
 */
export function applyDateTimeConfig<CallArguments extends object>({
    config,
    callArguments,
    extras,
}: {
    config: FrozenDateTimeConfigType;
    callArguments: CallArguments;
    extras?: Readonly<Record<string, unknown>> | undefined;
}): CallArguments {
    const { now, ...defaults } = config;
    const merged: Record<string, unknown> = { ...defaults, ...extras };

    for (const [key, value] of Object.entries(callArguments)) {
        if (value !== undefined) merged[key] = value;
    }

    if (now !== undefined && merged.now === undefined) {
        Object.defineProperty(merged, "now", { get: now, enumerable: true });
    }

    return merged as CallArguments;
}

/**
 * Wraps each function so that a call fills its omitted fields from the config.
 *
 * @param functions - Functions that take one argument object.
 */
export function bindDateTimeConfig<
    const Functions extends Record<string, ArgumentObjectFunctionType>,
>({
    config,
    functions,
    extras,
}: {
    config: FrozenDateTimeConfigType;
    functions: Functions;
    extras?: Readonly<Record<string, unknown>> | undefined;
}): BoundFunctionsType<Functions, DateTimeConfigType> {
    return Object.fromEntries(
        Object.entries(functions).map(([name, configurable]) => [
            name,
            (callArguments: object = {}) =>
                configurable(
                    applyDateTimeConfig({
                        config,
                        callArguments,
                        extras,
                    }) as never,
                ),
        ]),
    ) as BoundFunctionsType<Functions, DateTimeConfigType>;
}

/**
 * @param timeZone - Zone for a date-only string, when the config set one.
 * @returns A copy that keeps each entry's date and name.
 * @throws {@link TypeError} When an entry is not a date or `{ date, name? }`.
 * @throws {@link RangeError} When a holiday date is not a real date.
 */
function assertHolidays({
    holidays,
    timeZone,
    functionName,
    parameterPath,
}: {
    functionName: string;
    holidays: readonly (ConfiguredHolidayType | DateInputType)[];
    timeZone: string | undefined;
    parameterPath: string;
}): ConfiguredHolidayType[] {
    return readConfiguredHolidays({
        holidays,
        timeZone: timeZone ?? readSystemTimeZone(),
        functionName,
        parameterPath,
    }).map(({ date, name }) => {
        // A later change to the caller's `Date` must not move the holiday.
        const copy = isDateValue(date) ? new Date(date.getTime()) : date;

        return name === undefined ? { date: copy } : { date: copy, name };
    });
}

/**
 * @param argumentName - The parameter name used in an error.
 * @throws {@link RangeError} When `value` is not one of `allowed`.
 */
function assertEnum<Value extends string>({
    value,
    argumentName,
    allowed,
    functionName,
}: {
    functionName: string;
    value: unknown;
    argumentName: string;
    allowed: readonly Value[];
}): Value {
    if (typeof value !== "string" || !allowed.includes(value as Value)) {
        throw rangeError({
            functionName,
            argumentName,
            requirement: allowed.join(" or "),
            value,
        });
    }

    return value as Value;
}
