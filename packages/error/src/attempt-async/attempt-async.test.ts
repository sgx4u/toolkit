import { describe, expect, it } from "vitest";
import { attemptAsync } from "./attempt-async.js";

describe("attemptAsync", () => {
    it("reads a promise and a function", async () => {
        await expect(attemptAsync(Promise.resolve(1))).resolves.toEqual({
            ok: true,
            value: 1,
        });
        await expect(attemptAsync(() => Promise.resolve(2))).resolves.toEqual({
            ok: true,
            value: 2,
        });
        await expect(attemptAsync(() => 3)).resolves.toEqual({
            ok: true,
            value: 3,
        });
    });

    it("turns a rejection or a throw into a failure", async () => {
        await expect(
            attemptAsync(Promise.reject(new Error("a"))),
        ).resolves.toEqual({ ok: false, error: new Error("a") });
        await expect(
            attemptAsync(() => {
                throw "b";
            }),
        ).resolves.toEqual({ ok: false, error: new Error("b") });
    });

    it("catches only the listed classes", async () => {
        const expected = new RangeError("r");
        await expect(
            attemptAsync({
                run: Promise.reject(expected),
                errorClasses: [RangeError],
            }),
        ).resolves.toEqual({ ok: false, error: expected });
        const bug = new TypeError("typo");
        await expect(
            attemptAsync({
                run: () => Promise.reject(bug),
                errorClasses: [RangeError],
            }),
        ).rejects.toBe(bug);
        await expect(
            attemptAsync({ run: () => 1, errorClasses: [] }),
        ).resolves.toEqual({ ok: true, value: 1 });
    });
});
