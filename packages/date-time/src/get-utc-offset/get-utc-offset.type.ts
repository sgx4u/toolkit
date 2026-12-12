import type { DateInputType } from "../types/date-input.type.js";

export type GetUtcOffsetArgumentsType = {
    /** The instant to measure. */
    date: DateInputType;
    /** An IANA name or a fixed offset. */
    timeZone: string;
};
