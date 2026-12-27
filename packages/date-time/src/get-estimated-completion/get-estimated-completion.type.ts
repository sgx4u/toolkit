import type { DateInputType } from "../types/date-input.type.js";
import type {
    NowOptionsType,
    TimeZoneOptionsType,
} from "../types/options.type.js";

/** An estimate of when a job finishes at its average rate so far. */
export type EstimatedCompletionType = {
    /** Milliseconds still needed at the average rate since `startedAt`. */
    remainingMilliseconds: number;
    /** `now` plus `remainingMilliseconds`. */
    completesAt: Date;
    /** Units finished per second since `startedAt`. */
    unitsPerSecond: number;
};

export type GetEstimatedCompletionArgumentsType = NowOptionsType &
    TimeZoneOptionsType & {
        /** When the measured work started. */
        startedAt: DateInputType;
        /** Units finished since `startedAt`. */
        completed: number;
        /** Units the job needs in total. */
        total: number;
    };
