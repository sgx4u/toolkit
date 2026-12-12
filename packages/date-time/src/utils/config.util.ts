import type { ConfiguredHolidayType } from "../types/configured-holiday.type.js";
import type { DateTimeConfigType } from "../types/date-time-config.type.js";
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
    const source = config ?? {};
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
 * `now` from the config is read during this call. `formatPattern` and
 * `relativeTimeStyle` are applied only when `pattern` or `style` is requested.
 */
export function applyDateTimeConfig<CallArguments extends object>({
    config,
    callArguments,
    extras,
}: {
    config: FrozenDateTimeConfigType;
    callArguments: CallArguments;
    extras?: { pattern?: boolean; style?: boolean } | undefined;
}): CallArguments {
    const merged: Record<string, unknown> = {};

    copyDefined({ target: merged, key: "timeZone", value: config.timeZone });

    copyDefined({ target: merged, key: "locale", value: config.locale });

    copyDefined({
        target: merged,
        key: "weekStartsOn",
        value: config.weekStartsOn,
    });

    copyDefined({
        target: merged,
        key: "minimumDaysInFirstWeek",
        value: config.minimumDaysInFirstWeek,
    });

    copyDefined({
        target: merged,
        key: "workingDays",
        value: config.workingDays,
    });

    copyDefined({
        target: merged,
        key: "businessHours",
        value: config.businessHours,
    });

    copyDefined({
        target: merged,
        key: "disambiguation",
        value: config.disambiguation,
    });

    copyDefined({ target: merged, key: "holidays", value: config.holidays });

    copyDefined({ target: merged, key: "numeric", value: config.numeric });

    copyDefined({ target: merged, key: "overflow", value: config.overflow });

    copyDefined({
        target: merged,
        key: "fiscalYearStartMonth",
        value: config.fiscalYearStartMonth,
    });

    copyDefined({
        target: merged,
        key: "fiscalYearLabel",
        value: config.fiscalYearLabel,
    });

    if (extras?.pattern === true) {
        copyDefined({
            target: merged,
            key: "pattern",
            value: config.formatPattern,
        });
    }

    if (extras?.style === true) {
        copyDefined({
            target: merged,
            key: "style",
            value: config.relativeTimeStyle,
        });
    }

    const callArgumentRecord = callArguments as Record<string, unknown>;
    for (const key of Object.keys(callArgumentRecord)) {
        if (callArgumentRecord[key] !== undefined) {
            merged[key] = callArgumentRecord[key];
        }
    }

    if (callArgumentRecord.now === undefined && config.now !== undefined) {
        merged.now = config.now();
    }

    return merged as CallArguments;
}

/** @param value - The config value. `undefined` is skipped. */
function copyDefined({
    target,
    key,
    value,
}: {
    target: Record<string, unknown>;
    key: string;
    value: unknown;
}): void {
    if (value !== undefined) target[key] = value;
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
    }).map(({ date, name }) =>
        name === undefined ? { date } : { date, name },
    );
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
