import type { DurationType } from "../types/duration.type.js";
import type { LocaleOptionsType } from "../types/options.type.js";

/** How a duration is written for people. */
export type FormatDurationOptionsType = LocaleOptionsType & {
    /**
     * `"digital"` is a clock.
     *
     * @defaultValue `"long"`
     */
    style?: "long" | "short" | "narrow" | "digital";
};

export type FormatDurationArgumentsType = FormatDurationOptionsType & {
    /** The duration to format. */
    duration: DurationType;
};
