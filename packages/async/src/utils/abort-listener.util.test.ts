import { describe, expect, it, vi } from "vitest";
import { addAbortListener } from "./abort-listener.util.js";

describe("addAbortListener", () => {
    it("adds one listener for all, and removes it after the last", () => {
        const { signal } = new AbortController();
        const add = vi.spyOn(signal, "addEventListener");
        const remove = vi.spyOn(signal, "removeEventListener");
        const first = addAbortListener(signal, () => undefined);
        const second = addAbortListener(signal, () => undefined);

        first();
        first();
        expect(remove).not.toHaveBeenCalled();
        second();

        expect(add).toHaveBeenCalledOnce();
        expect(remove).toHaveBeenCalledOnce();
    });

    it("calls the listeners that are left, in order", () => {
        const controller = new AbortController();
        const called: number[] = [];
        const [, removeSecond] = [1, 2, 3].map((id) =>
            addAbortListener(controller.signal, () => called.push(id)),
        );
        removeSecond?.();
        controller.abort();

        expect(called).toEqual([1, 3]);
    });

    it("listens again to a signal that every listener has left", () => {
        const controller = new AbortController();
        const listener = vi.fn();
        addAbortListener(controller.signal, () => undefined)();
        addAbortListener(controller.signal, listener);
        controller.abort();

        expect(listener).toHaveBeenCalledOnce();
    });
});
