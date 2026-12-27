import type { LocaleOptionsType } from "../types/options.type.js";

/** How month names are requested. */
export type MonthNameOptionsType = LocaleOptionsType & {
    /**
     * The name length.
     *
     * @defaultValue `"long"`
     */
    width?: "long" | "short" | "narrow";
    /**
     * `"format"` is the name used inside a date. `"standalone"` is the name
     * alone.
     *
     * @defaultValue `"standalone"`
     */
    context?: "format" | "standalone";
};

export type GetMonthNamesArgumentsType = MonthNameOptionsType;
