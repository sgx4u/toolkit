import type { DateInputType } from "../types/date-input.type.js";
import type {
    NowOptionsType,
    TimeZoneOptionsType,
} from "../types/options.type.js";
import type { TimeUnitType } from "../types/time.type.js";

export type GetRelativeTimePartsArgumentsType = NowOptionsType &
    TimeZoneOptionsType & {
        /** The date to describe. */
        date: DateInputType;
        /**
         * `"auto"` picks the unit from the elapsed time. Weeks are never
         * chosen automatically.
         *
         * @defaultValue `"auto"`
         */
        unit?: TimeUnitType | "auto";
    };
