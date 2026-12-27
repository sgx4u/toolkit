import type { DateInputType } from "../types/date-input.type.js";
import type { DisambiguationOptionsType } from "../types/options.type.js";

export type ChangeTimeZoneKeepingWallTimeArgumentsType =
    DisambiguationOptionsType & {
        /** The original instant. */
        date: DateInputType;
        /** The zone the clock reading is taken from. */
        fromTimeZone: string;
        /** The zone that should show the same clock reading. */
        toTimeZone: string;
    };
