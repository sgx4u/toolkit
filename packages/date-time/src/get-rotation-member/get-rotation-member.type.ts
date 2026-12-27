import type { DateInputType } from "../types/date-input.type.js";
import type { DurationType } from "../types/duration.type.js";
import type { TimeZoneOptionsType } from "../types/options.type.js";

/** The member on duty for one shift of a rotation. */
export type RotationMemberType<Member> = {
    /** The member on duty, the same value as `members[index]`. */
    member: Member;
    /** The index of `member` in `members`. */
    index: number;
    /** The first instant of the shift. */
    start: Date;
    /** The instant the next shift starts. The shift excludes it. */
    end: Date;
};

export type GetRotationMemberArgumentsType<Member> = TimeZoneOptionsType & {
    /** The members in handover order. The first shift belongs to `members[0]`. */
    members: readonly Member[];
    /** The instant the first shift starts. */
    start: DateInputType;
    /**
     * How long each shift lasts, such as `{ days: 1 }` or `{ weeks: 1 }`.
     * Every handover is counted from `start`, as `getBillingPeriod` counts
     * period boundaries from its anchor.
     */
    every: DurationType;
    /** The instant whose shift is returned. */
    date: DateInputType;
};
