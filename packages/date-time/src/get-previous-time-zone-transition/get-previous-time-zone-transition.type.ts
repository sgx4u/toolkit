import type { DateInputType } from "../types/date-input.type.js";

export type GetPreviousTimeZoneTransitionArgumentsType = {
    /** A transition at this exact instant is not returned. */
    date: DateInputType;
    /** An IANA name or a fixed offset. */
    timeZone: string;
};
