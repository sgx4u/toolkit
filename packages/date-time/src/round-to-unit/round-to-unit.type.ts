import type { DateInputType } from "../types/date-input.type.js";
import type {
    TimeZoneOptionsType,
    WeekOptionsType,
} from "../types/options.type.js";
import type { TimeUnitType } from "../types/time.type.js";

export type RoundToUnitArgumentsType = TimeZoneOptionsType &
    WeekOptionsType & {
        /** The instant to round. */
        date: DateInputType;
        /** The unit to round to. */
        unit: TimeUnitType | "decade";
        /**
         * How many units form one step. For minutes, `15` rounds to the quarter hour.
         *
         * @defaultValue `1`
         */
        increment?: number;
        /**
         * `"nearest"` at the halfway point moves later.
         *
         * @defaultValue `"nearest"`
         */
        mode?: "nearest" | "down" | "up";
    };
