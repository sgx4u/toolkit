/** What `run` receives. */
export type ScheduleRunContextType = {
    /** The time this run was planned for, not the time it started. */
    time: Date;
    /** Aborts when the schedule is stopped. */
    signal: AbortSignal;
};

/** What `onError` receives. */
export type ScheduleErrorType = {
    /** What `run` or `getNextTime` threw. */
    error: unknown;
    /** The planned time of the run. Absent when `getNextTime` failed. */
    time?: Date;
};

/** Arguments of `createSchedule`. */
export type CreateScheduleArgumentsType = {
    /**
     * Gives the next time to run, at or after `from`. `undefined` ends the
     * schedule. For a cron expression use `getNextCronRuns` of
     * `@sgx4u/date-time`:
     * `(from) => getNextCronRuns({ schedule: "0 9 * * 1-5", now: from })![0]`.
     * With `!`, an expression that is not valid reaches `onError`.
     */
    getNextTime: (from: Date) => Date | undefined;
    /** The work. The next time is looked up when it has ended. */
    run: (context: ScheduleRunContextType) => unknown;
    /**
     * Is told what `run` threw; the schedule goes on. When `getNextTime`
     * fails, it is told that and the schedule ends. It is not told the
     * `AbortError` of a run that `stop` ended.
     */
    onError: (failure: ScheduleErrorType) => void;
};

/** A schedule that is running. */
export type ScheduleType = {
    /**
     * Ends the schedule and aborts the signal of a run that is going on. The
     * promise resolves when that run has ended, so do not await it inside
     * `run`.
     */
    stop: () => Promise<void>;
};
