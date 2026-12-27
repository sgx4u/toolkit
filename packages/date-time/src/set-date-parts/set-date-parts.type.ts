import type { DateInputType } from "../types/date-input.type.js";
import type { DatePartsInputType } from "../types/time.type.js";
import type {
    DisambiguationType,
    OverflowType,
} from "../types/options.type.js";

export type SetDatePartsArgumentsType = {
    /** The starting instant. */
    date: DateInputType;
    /** The fields to replace. Omitted fields stay as they are. */
    parts: Partial<DatePartsInputType>;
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
     * What to do when the day does not exist in the resulting month.
     *
     * @defaultValue `"constrain"`
     */
    overflow?: OverflowType;
};
