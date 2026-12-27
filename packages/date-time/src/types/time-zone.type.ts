/** One change of a zone's offset from UTC. */
export type TimeZoneTransitionType = {
    /** The instant the offset changes. */
    instant: Date;
    /** The offset from UTC, in minutes, before the change. */
    offsetMinutesBefore: number;
    /** The offset from UTC, in minutes, at and after the change. */
    offsetMinutesAfter: number;
};

/** Whether a wall-clock time exists once, twice, or not at all. */
export type WallTimeStatusType = "valid" | "skipped" | "repeated";
