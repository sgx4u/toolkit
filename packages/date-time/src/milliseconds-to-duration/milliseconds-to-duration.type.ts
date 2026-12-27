import type { ClockUnitType } from "../types/time.type.js";

/** Which units a millisecond length is split into. */
export type MillisecondsToDurationOptionsType = {
    /**
     * `"week"` uses 7 days and `"day"` uses 24 hours.
     *
     * @defaultValue `"day"`
     */
    largestUnit?: "week" | ClockUnitType | "day";
    /**
     * The smallest unit in the result. It must be a clock unit.
     *
     * @defaultValue `"millisecond"`
     */
    smallestUnit?: ClockUnitType;
};

export type MillisecondsToDurationArgumentsType =
    MillisecondsToDurationOptionsType & {
        /** The signed length in milliseconds. */
        milliseconds: number;
    };
