import type { DurationType } from "../types/duration.type.js";

/** How a clock-style duration is written. */
export type FormatDurationAsClockOptionsType = {
    /**
     * Whether a zero hour field is kept.
     *
     * @defaultValue `true`
     */
    alwaysShowHours?: boolean;
    /**
     * Whether milliseconds are appended.
     *
     * @defaultValue `false`
     */
    showMilliseconds?: boolean;
};

export type FormatDurationAsClockArgumentsType =
    FormatDurationAsClockOptionsType & {
        /** A duration or a millisecond count. */
        duration: DurationType | number;
    };
