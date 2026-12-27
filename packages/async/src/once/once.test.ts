import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { once } from "./once.js";

describe("once", () => {
    it("runs on the first call only", () => {
        const run = vi.fn((value: number) => value * 2);
        const double = once(run);

        expect([double(2), double(5)]).toEqual([4, 4]);
        expect(run).toHaveBeenCalledOnce();
    });

    it("keeps an undefined result", () => {
        const run = vi.fn(() => undefined);
        const start = once(run);
        start();
        start();

        expect(run).toHaveBeenCalledOnce();
    });

    it("runs again after reset", () => {
        let count = 0;
        const next = once(() => ++count);
        next();
        next.reset();

        expect(next()).toBe(2);
    });

    it("passes this to run", () => {
        const user = {
            name: "Ana",
            getName: once(function (this: { name: string }) {
                return this.name;
            }),
        };

        expect(user.getName()).toBe("Ana");
    });

    it("does not keep a throw", () => {
        let count = 0;
        const connect = once(() => {
            count += 1;
            if (count === 1) throw new Error("down");

            return count;
        });

        expect(connect).toThrow("down");
        expect(connect()).toBe(2);
    });

    it("shares a pending promise and drops a rejected one", async () => {
        let count = 0;
        const connect = once(async () => {
            count += 1;
            if (count === 1) throw new Error("down");

            return count;
        });
        const first = connect();

        expect(connect()).toBe(first);
        await expect(first).rejects.toThrow("down");
        await expect(connect()).resolves.toBe(2);
        await expect(connect()).resolves.toBe(2);
    });

    it("keeps a newer result when an older promise rejects late", async () => {
        let count = 0;
        const load = once(async () => {
            count += 1;
            if (count === 1) throw new Error("old");

            return count;
        });
        const old = load();
        load.reset();
        const newer = load();
        await expect(old).rejects.toThrow("old");

        expect(load()).toBe(newer);
    });

    it("keeps the type of run", () => {
        const identity = once(<Value>(value: Value) => value);
        const first: number = identity(1);

        expect(first).toBe(1);
        expectTypeOf(identity<string>).returns.toEqualTypeOf<string>();
        expectTypeOf(identity.reset).toEqualTypeOf<() => void>();
    });

    it("keeps a thenable that is not a Promise", () => {
        const then = vi.fn();
        const run = vi.fn(() => ({ then }));
        const query = once(run);

        expect(query()).toBe(query());
        expect(run).toHaveBeenCalledOnce();
        expect(then).not.toHaveBeenCalled();
    });

    it("runs again for a call that run makes before it returns", () => {
        let count = 0;
        const start: () => number = once((): number => {
            count += 1;

            return count === 1 ? start() + 10 : count;
        });

        expect(start()).toBe(12);
        expect(start()).toBe(12);
        expect(count).toBe(2);
    });
});
