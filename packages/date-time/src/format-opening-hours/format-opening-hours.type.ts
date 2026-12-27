import type { WeeklyScheduleType } from "../types/schedule.type.js";
import type { WeekdayType } from "../types/time.type.js";
import type {
    LocaleOptionsType,
    WeekOptionsType,
} from "../types/options.type.js";

export type FormatOpeningHoursArgumentsType = LocaleOptionsType &
    WeekOptionsType & {
        /** Weekly hours, the same shape `isOpenAt` takes. */
        schedule: WeeklyScheduleType;
        /**
         * The word written for a day with no hours. `Intl` has no such word.
         */
        closedLabel: string;
        /**
         * A 12-hour or 24-hour clock.
         *
         * @defaultValue The clock the locale uses.
         */
        hourCycle?: "h12" | "h23";
        /**
         * The name length of a weekday.
         *
         * @defaultValue `"short"`
         */
        width?: "long" | "short" | "narrow";
        /**
         * ISO weekday number that starts the week. `1` is Monday.
         *
         * @defaultValue `1`
         */
        weekStartsOn?: WeekdayType;
    };
