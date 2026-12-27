import type { DurationType } from "../types/duration.type.js";

/** How many compact units to print. */
export type FormatDurationCompactOptionsType = {
    /**
     * The maximum number of non-zero units.
     *
     * @defaultValue `2`
     */
    maximumUnitCount?: number;
    /**
     * The text between units.
     *
     * @defaultValue `" "`
     */
    separator?: string;
};

export type FormatDurationCompactArgumentsType =
    FormatDurationCompactOptionsType & {
        /** A duration or a millisecond count. */
        duration: DurationType | number;
    };
