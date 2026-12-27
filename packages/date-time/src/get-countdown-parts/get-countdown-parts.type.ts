import type { DateInputType } from "../types/date-input.type.js";
import type {
    NowOptionsType,
    TimeZoneOptionsType,
} from "../types/options.type.js";

export type GetCountdownPartsArgumentsType = NowOptionsType &
    TimeZoneOptionsType & {
        /** The instant being counted down to. */
        target: DateInputType;
        /**
         * Days are 24-hour stretches of elapsed time.
         *
         * @defaultValue `"day"`
         */
        largestUnit?: "day" | "hour" | "minute" | "second";
    };
