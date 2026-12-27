import type { DateInputType } from "../types/date-input.type.js";
import type { DurationType } from "../types/duration.type.js";
import type {
    DisambiguationType,
    OverflowType,
} from "../types/options.type.js";

/** Options for {@link subtractDuration}. */
export type SubtractDurationOptionsType = {
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset
     * (`+05:30`, `+0530`, or `+05`).
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
    /**
     * Which instant to use at a daylight-saving gap or overlap.
     *
     * @defaultValue `"compatible"`
     */
    disambiguation?: DisambiguationType;
    /**
     * What to do when the day does not exist in the target month.
     *
     * @defaultValue `"constrain"`
     */
    overflow?: OverflowType;
};

export type SubtractDurationArgumentsType = SubtractDurationOptionsType & {
    /** The starting instant. */
    date: DateInputType;
    /** The length to subtract. Every field must share one sign. */
    duration: DurationType;
};
