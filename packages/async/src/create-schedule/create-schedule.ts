import { isAbortError } from "../is-abort-error/is-abort-error.js";
import { report } from "../utils/report.util.js";
import { wait } from "../utils/wait.util.js";
import type {
    CreateScheduleArgumentsType,
    ScheduleType,
} from "./create-schedule.type.js";

/** The longest wait before the clock is read again, in milliseconds. */
const longestWait = 60_000;

/**
 * Runs work at planned times, such as those of a cron expression, until it is
 * stopped.
 *
 * Runs never overlap: a time that passes while a run is going on is skipped.
 * The clock is read again at least once a minute, so a change of the clock or a
 * computer that slept moves the next run with it. A time that passed during
 * sleep runs once, late. The waiting keeps a Node process alive, and the
 * schedule lives in this process only: two servers run the work twice.
 *
 * `onError` gets a {@link RangeError} and the schedule ends when
 * `getNextTime` gives an invalid date or one before `from`.
 *
 * @example
 * const everyHour = createSchedule({
 *     getNextTime: (from) => new Date(Math.ceil(from.getTime() / 3_600_000) * 3_600_000),
 *     run: async ({ signal }) => { await sendReport({ signal }); },
 *     onError: ({ error }) => console.error(error),
 * });
 * await everyHour.stop();
 * @see {@link poll} Runs a check until it gives what you wait for.
 * @see {@link sleep} Waits once.
 */
export function createSchedule({
    getNextTime,
    run,
    onError,
}: CreateScheduleArgumentsType): ScheduleType {
    const controller = new AbortController();
    const { signal } = controller;
    const ended = repeat().catch((error: unknown) => {
        if (!signal.aborted) report(onError, { error });
    });

    /** Waits for each time and runs the work. */
    async function repeat(): Promise<void> {
        // Numbers, because a callback may change the date it is given.
        let from = Date.now();
        while (!signal.aborted) {
            const time = getNextTime(new Date(from))?.getTime();
            if (time === undefined) return;
            if (!(time >= from)) {
                throw new RangeError(
                    "createSchedule: getNextTime must return a valid date at or after from",
                );
            }

            await waitUntil(time, signal);
            try {
                await run({ time: new Date(time), signal });
            } catch (error) {
                // The abort of `stop` is no failure.
                if (!signal.aborted || !isAbortError(error)) {
                    report(onError, { error, time: new Date(time) });
                }
            }

            // One past this time, so that the same time is not found again.
            from = Math.max(Date.now(), time + 1);
        }
    }

    return {
        stop: () => {
            controller.abort();

            return ended;
        },
    };
}

/** Waits until the clock shows `time`, or rejects when `signal` aborts. */
async function waitUntil(time: number, signal: AbortSignal): Promise<void> {
    for (;;) {
        const left = time - Date.now();
        await wait(Math.min(left, longestWait), signal);
        if (Date.now() >= time) return;
    }
}
