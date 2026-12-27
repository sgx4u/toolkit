import type { DateInputType } from "../types/date-input.type.js";
import type { TimeUnitType } from "../types/time.type.js";

/** Which units a difference is broken into. */
export type DifferenceAsDurationOptionsType = {
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset
     * (`+05:30`, `+0530`, or `+05`).
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
    /**
     * The largest unit in the result. Weeks appear only when this or
     * `smallestUnit` is `"week"`.
     *
     * @defaultValue `"year"`
     */
    largestUnit?: TimeUnitType;
    /**
     * A clock unit may be fractional so the duration adds back exactly.
     *
     * @defaultValue `"millisecond"`
     */
    smallestUnit?: TimeUnitType;
};

export type DifferenceAsDurationArgumentsType =
    DifferenceAsDurationOptionsType & {
        /** The end instant. */
        later: DateInputType;
        /** The start instant. */
        earlier: DateInputType;
    };
