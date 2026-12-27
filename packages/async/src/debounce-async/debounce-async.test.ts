import {
    afterEach,
    beforeEach,
    describe,
    expect,
    expectTypeOf,
    it,
    vi,
} from "vitest";
import { debounceAsync } from "./debounce-async.js";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("debounceAsync", () => {
    it("settles every waiting call with one run", async () => {
        const run = vi.fn(async (name: string) => `${name}!`);
        const check = debounceAsync({ run, wait: 100 });
        const first = check("an");
        const second = check("ana");

        expect(second).toBe(first);
        expect(check.isPending()).toBe(true);
        await vi.advanceTimersByTimeAsync(100);

        await expect(first).resolves.toBe("ana!");
        expect(run.mock.calls).toEqual([["ana"]]);
        expect(check.isPending()).toBe(false);
    });

    it("gives the next calls their own run", async () => {
        const check = debounceAsync({
            run: async (value: number) => value,
            wait: 100,
        });
        const first = check(1);
        await vi.advanceTimersByTimeAsync(100);
        const second = check(2);
        await vi.advanceTimersByTimeAsync(100);

        await expect(Promise.all([first, second])).resolves.toEqual([1, 2]);
    });

    it("runs during calls that do not stop with maximumWait", async () => {
        const run = vi.fn(async (value: number) => value);
        const check = debounceAsync({ run, wait: 100, maximumWait: 150 });
        const first = check(1);
        await vi.advanceTimersByTimeAsync(90);
        void check(2);
        await vi.advanceTimersByTimeAsync(60);

        await expect(first).resolves.toBe(2);
    });

    it.each([
        [
            "rejects",
            async () => {
                throw new Error("down");
            },
        ],
        [
            "throws",
            (): Promise<never> => {
                throw new Error("down");
            },
        ],
    ])("rejects the calls when run %s", async (_name, run) => {
        const load = debounceAsync({ run, wait: 10 });
        const rejected = expect(load()).rejects.toThrow("down");
        await vi.advanceTimersByTimeAsync(10);

        await rejected;
    });

    it("rejects the waiting calls on cancel", async () => {
        const run = vi.fn(async () => 1);
        const load = debounceAsync({ run, wait: 10 });
        const rejected = expect(load()).rejects.toMatchObject({
            name: "AbortError",
        });
        load.cancel();
        load.cancel();
        await vi.advanceTimersByTimeAsync(10);

        await rejected;
        expect(run).not.toHaveBeenCalled();
        expect(load.isPending()).toBe(false);
    });

    it("runs at once on flush", async () => {
        const load = debounceAsync({
            run: async (value: number) => value,
            wait: 10_000,
        });

        expect(load.flush()).toBeUndefined();
        const call = load(5);
        expect(load.flush()).toBe(call);
        await expect(call).resolves.toBe(5);
    });

    it("keeps this", async () => {
        const getId = debounceAsync({
            run: async function (this: { id: number }) {
                return this.id;
            },
            wait: 0,
        });
        const call = getId.call({ id: 4 });
        await vi.advanceTimersByTimeAsync(0);

        await expect(call).resolves.toBe(4);
    });

    it.each([
        [{ wait: -1 }, "wait must be 0 or more, received -1"],
        [
            { wait: 10, maximumWait: 1 },
            "maximumWait must be 10 or more, received 1",
        ],
    ])("throws for %o", (options, message) => {
        expect(() => debounceAsync({ run: async () => 1, ...options })).toThrow(
            `debounceAsync: ${message}`,
        );
    });

    it("keeps the type of run", async () => {
        const load = debounceAsync({
            run: async <Value>(value: Value) => value,
            wait: 0,
        });
        const call = load(1);
        expectTypeOf(call).toEqualTypeOf<Promise<number>>();
        await vi.advanceTimersByTimeAsync(0);

        await expect(call).resolves.toBe(1);
    });

    it("gives a promise of its own", async () => {
        const run = () =>
            Object.assign(Promise.resolve("a"), { abort: () => undefined });
        const call = debounceAsync({ run, wait: 0 })();
        expect(call).not.toHaveProperty("abort");
        await vi.advanceTimersByTimeAsync(0);
        await expect(call).resolves.toBe("a");
    });
});
