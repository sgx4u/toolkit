import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSchedule } from "./create-schedule.js";

const start = Date.UTC(2026, 0, 1);
const hour = 3_600_000;

/** The next full hour, `from` included. */
function getNextHour(from: Date): Date {
    return new Date(Math.ceil(from.getTime() / hour) * hour);
}

beforeEach(() => {
    vi.useFakeTimers({ now: start + 1 });
});

afterEach(() => {
    vi.useRealTimers();
});

describe("createSchedule", () => {
    it("runs at each time and never twice at one", async () => {
        const times: number[] = [];
        const onError = vi.fn();
        const schedule = createSchedule({
            getNextTime: getNextHour,
            run: ({ time }) => {
                expect(Date.now()).toBe(time.getTime());
                times.push((time.getTime() - start) / hour);
            },
            onError,
        });
        await vi.advanceTimersByTimeAsync(3 * hour);
        expect(times).toEqual([1, 2, 3]);

        await schedule.stop();
        await vi.advanceTimersByTimeAsync(3 * hour);
        expect(times).toHaveLength(3);
        expect(vi.getTimerCount()).toBe(0);
        expect(onError).not.toHaveBeenCalled();
    });

    it("skips the times that pass during a run", async () => {
        const times: number[] = [];
        const onError = vi.fn();
        const schedule = createSchedule({
            getNextTime: getNextHour,
            run: async ({ time }) => {
                times.push((time.getTime() - start) / hour);
                await new Promise((resolve) => {
                    setTimeout(resolve, 2.5 * hour);
                });
            },
            onError,
        });
        await vi.advanceTimersByTimeAsync(5 * hour);
        expect(times).toEqual([1, 4]);
        const stopped = schedule.stop();
        await vi.advanceTimersByTimeAsync(3 * hour);
        await stopped;
        expect(onError).not.toHaveBeenCalled();
    });

    it("runs once, late, after the clock jumped past several times", async () => {
        const run = vi.fn();
        const onError = vi.fn();
        const schedule = createSchedule({
            getNextTime: getNextHour,
            run,
            onError,
        });
        await vi.advanceTimersByTimeAsync(60_000);
        vi.setSystemTime(start + 5.5 * hour);
        await vi.advanceTimersByTimeAsync(60_000);
        expect(run).toHaveBeenCalledTimes(1);
        expect(run.mock.lastCall![0].time).toEqual(new Date(start + hour));
        await vi.advanceTimersByTimeAsync(hour);
        expect(run.mock.lastCall![0].time).toEqual(new Date(start + 6 * hour));
        await schedule.stop();
        expect(onError).not.toHaveBeenCalled();
    });

    it("tells onError what run threw and goes on", async () => {
        const onError = vi.fn(() => {
            throw new Error("from onError");
        });
        const error = new Error("x");
        const schedule = createSchedule({
            getNextTime: getNextHour,
            run: () => {
                throw error;
            },
            onError,
        });
        await vi.advanceTimersByTimeAsync(2 * hour);
        expect(onError.mock.calls).toEqual([
            [{ error, time: new Date(start + hour) }],
            [{ error, time: new Date(start + 2 * hour) }],
        ]);
        await schedule.stop();
    });

    it("aborts a run on stop and waits for its end", async () => {
        const onError = vi.fn();
        let isDone = false;
        const schedule = createSchedule({
            getNextTime: getNextHour,
            run: ({ signal }) =>
                new Promise((_, reject) => {
                    signal.addEventListener("abort", () => {
                        isDone = true;
                        reject(signal.reason as Error);
                    });
                }),
            onError,
        });
        await vi.advanceTimersByTimeAsync(hour);
        await schedule.stop();
        expect(isDone).toBe(true);
        expect(onError).not.toHaveBeenCalled();
    });

    it("ends when there is no next time or it cannot be used", async () => {
        const run = vi.fn();
        const onError = vi.fn();
        const failure = new Error("x");
        const sources: (() => Date | undefined)[] = [
            () => undefined,
            () => new Date(Number.NaN),
            () => new Date(start),
            () => {
                throw failure;
            },
        ];
        for (const getNextTime of sources) {
            createSchedule({ getNextTime, run, onError });
        }
        await vi.advanceTimersByTimeAsync(hour);
        expect(run).not.toHaveBeenCalled();
        expect(onError.mock.calls).toEqual([
            [{ error: expect.any(RangeError) }],
            [{ error: expect.any(RangeError) }],
            [{ error: failure }],
        ]);
    });

    it("runs at a time that is now", async () => {
        const run = vi.fn();
        const onError = vi.fn();
        const times = [new Date(start + 1)];
        createSchedule({ getNextTime: () => times.shift(), run, onError });
        await vi.advanceTimersByTimeAsync(0);

        expect(run).toHaveBeenCalledOnce();
        expect(onError).not.toHaveBeenCalled();
    });

    it("refuses a time before from when getNextTime changes from itself", async () => {
        const run = vi.fn();
        const onError = vi.fn();
        createSchedule({
            getNextTime: (from) => {
                from.setTime(start);
                return from;
            },
            run,
            onError,
        });
        await vi.advanceTimersByTimeAsync(hour);

        expect(run).not.toHaveBeenCalled();
        expect(onError.mock.calls).toEqual([
            [{ error: expect.any(RangeError) }],
        ]);
    });

    it("keeps to its times when run changes the date it gets", async () => {
        const error = new Error("x");
        const run = vi.fn(({ time }: { time: Date }) => {
            time.setTime(time.getTime() + 24 * hour);
            throw error;
        });
        const onError = vi.fn();
        const schedule = createSchedule({
            getNextTime: getNextHour,
            run,
            onError,
        });
        await vi.advanceTimersByTimeAsync(2 * hour);
        await schedule.stop();

        expect(onError.mock.calls).toEqual([
            [{ error, time: new Date(start + hour) }],
            [{ error, time: new Date(start + 2 * hour) }],
        ]);
    });

    it("tells onError when a run fails for another reason after stop", async () => {
        const error = new Error("write failed");
        const onError = vi.fn();
        const schedule = createSchedule({
            getNextTime: getNextHour,
            run: async () => {
                await new Promise((resolve) => {
                    setTimeout(resolve, 20);
                });
                throw error;
            },
            onError,
        });
        await vi.advanceTimersByTimeAsync(hour);
        const stopped = schedule.stop();
        await vi.advanceTimersByTimeAsync(20);
        await stopped;

        expect(onError.mock.calls).toEqual([
            [{ error, time: new Date(start + hour) }],
        ]);
    });

    it("tells onError an AbortError that stop did not cause", async () => {
        const error = new DOMException("request replaced", "AbortError");
        const onError = vi.fn();
        const schedule = createSchedule({
            getNextTime: getNextHour,
            run: () => Promise.reject(error),
            onError,
        });
        await vi.advanceTimersByTimeAsync(hour);
        await schedule.stop();

        expect(onError.mock.calls).toEqual([
            [{ error, time: new Date(start + hour) }],
        ]);
    });
});
