import { describe, expect, it, vi } from "vitest";
import { listenOnce } from "./listen-once.js";

describe("listenOnce", () => {
    it("resolves with the next event and removes the listener", async () => {
        const target = new EventTarget();
        const remove = vi.spyOn(target, "removeEventListener");
        const signal = new AbortController().signal;
        const opened = listenOnce({ target, name: "open", signal });
        const event = new Event("open");

        target.dispatchEvent(new Event("close"));
        target.dispatchEvent(event);

        await expect(opened).resolves.toBe(event);
        expect(remove).toHaveBeenCalledTimes(1);
    });

    it("rejects with the abort reason and removes the listener", async () => {
        const target = new EventTarget();
        const remove = vi.spyOn(target, "removeEventListener");
        const controller = new AbortController();
        const opened = listenOnce({
            target,
            name: "open",
            signal: controller.signal,
        });

        controller.abort(new Error("late"));

        await expect(opened).rejects.toThrow("late");
        expect(remove).toHaveBeenCalledTimes(1);
    });

    it("does not listen when the signal has already aborted", async () => {
        const target = new EventTarget();
        const add = vi.spyOn(target, "addEventListener");

        await expect(
            listenOnce({ target, name: "open", signal: AbortSignal.abort() }),
        ).rejects.toMatchObject({ name: "AbortError" });
        expect(add).not.toHaveBeenCalled();
    });

    it("waits for the first event that passes the filter", async () => {
        const target = new EventTarget();
        const reply = listenOnce<CustomEvent<number>>({
            target,
            name: "message",
            filter: (event) => event.detail === 2,
        });
        const second = new CustomEvent("message", { detail: 2 });

        target.dispatchEvent(new CustomEvent("message", { detail: 1 }));
        target.dispatchEvent(second);
        target.dispatchEvent(new CustomEvent("message", { detail: 2 }));

        await expect(reply).resolves.toBe(second);
    });

    it("rejects with an error that has the failing event as its cause", async () => {
        const target = new EventTarget();
        const remove = vi.spyOn(target, "removeEventListener");
        const opened = listenOnce({
            target,
            name: "open",
            rejectNames: ["error", "close"],
            filter: () => false,
        });
        const close = new Event("close");

        target.dispatchEvent(new Event("open"));
        target.dispatchEvent(close);

        await expect(opened).rejects.toMatchObject({
            message:
                'listenOnce: a "close" event came while waiting for "open"',
            cause: close,
        });
        expect(remove.mock.calls.map(([type]) => type)).toEqual([
            "open",
            "error",
            "close",
        ]);
    });

    it("rejects with the error that the failing event carries", async () => {
        const target = new EventTarget();
        const loaded = listenOnce({
            target,
            name: "load",
            rejectNames: ["error"],
        });
        const error = new TypeError("broken");

        target.dispatchEvent(Object.assign(new Event("error"), { error }));

        await expect(loaded).rejects.toBe(error);
    });

    it("wraps a failing event whose error is not an Error", async () => {
        const target = new EventTarget();
        const loaded = listenOnce({
            target,
            name: "load",
            rejectNames: ["error"],
        });
        const event = Object.assign(new Event("error"), { error: "text" });

        target.dispatchEvent(event);

        await expect(loaded).rejects.toMatchObject({ cause: event });
    });

    it("resolves with an event whose name is also in rejectNames", async () => {
        const target = new EventTarget();
        const closed = listenOnce({
            target,
            name: "close",
            rejectNames: ["error", "close"],
        });
        const event = new Event("close");

        target.dispatchEvent(event);

        await expect(closed).resolves.toBe(event);
    });

    it("rejects with what the filter throws and removes every listener", async () => {
        const target = new EventTarget();
        const remove = vi.spyOn(target, "removeEventListener");
        const reply = listenOnce({
            target,
            name: "message",
            rejectNames: ["error"],
            filter: () => {
                throw new Error("bad filter");
            },
        });

        target.dispatchEvent(new Event("message"));

        await expect(reply).rejects.toThrow("bad filter");
        expect(remove).toHaveBeenCalledTimes(2);
    });

    it("removes the listeners of rejectNames on success and on abort", async () => {
        const target = new EventTarget();
        const remove = vi.spyOn(target, "removeEventListener");
        const controller = new AbortController();
        const options = { target, name: "open", rejectNames: ["error"] };
        const opened = listenOnce(options);
        target.dispatchEvent(new Event("open"));
        await opened;
        expect(remove).toHaveBeenCalledTimes(2);

        const late = listenOnce({ ...options, signal: controller.signal });
        controller.abort(new Error("late"));

        await expect(late).rejects.toThrow("late");
        expect(remove).toHaveBeenCalledTimes(4);
    });
});
