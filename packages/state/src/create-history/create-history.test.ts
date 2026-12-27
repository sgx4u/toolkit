import { describe, expect, it, vi } from "vitest";
import { createHistory } from "./create-history.js";

describe("createHistory", () => {
    it("goes back and forward through the changes", () => {
        const history = createHistory({ initialValue: 1 });
        const listener = vi.fn(() => [history.canUndo(), history.canRedo()]);
        history.subscribe(listener);

        history.set(2);
        history.update((value) => value + 1);
        history.undo();
        history.undo();
        history.undo();
        expect(history.get()).toBe(1);
        history.redo();
        expect(history.get()).toBe(2);

        expect(listener.mock.results.map((result) => result.value)).toEqual([
            [true, false],
            [true, false],
            [true, true],
            [false, true],
            [true, true],
        ]);
    });

    it("drops the redo steps on a new change", () => {
        const history = createHistory({ initialValue: 1 });
        history.set(2);
        history.undo();

        history.set(3);
        history.redo();

        expect(history.get()).toBe(3);
        expect(history.canRedo()).toBe(false);
    });

    it("adds no step for an equal value, and forgets steps on clear", () => {
        const history = createHistory({
            initialValue: "a",
            isEqual: (left, right) =>
                left.toLowerCase() === right.toLowerCase(),
        });
        history.set("A");
        expect(history.canUndo()).toBe(false);

        history.set("b");
        history.undo();
        history.clear();

        expect(history.get()).toBe("a");
        expect(history.canUndo()).toBe(false);
        expect(history.canRedo()).toBe(false);
    });

    it("forgets the oldest step at the limit", () => {
        const history = createHistory({ initialValue: 0, maximumSize: 2 });
        for (const value of [1, 2, 3]) history.set(value);

        for (let step = 0; step < 5; step += 1) history.undo();

        expect(history.get()).toBe(1);
    });

    it("keeps 100 steps by default", () => {
        const history = createHistory({ initialValue: 0 });
        for (let value = 1; value <= 150; value += 1) history.set(value);

        while (history.canUndo()) history.undo();

        expect(history.get()).toBe(50);
    });

    it("makes a group one step and tells it once", () => {
        const history = createHistory({ initialValue: 0 });
        const listener = vi.fn(() => history.canUndo());
        history.subscribe(listener);

        history.group(() => {
            history.set(1);
            history.group(() => history.set(2));
        });

        expect(listener.mock.calls).toEqual([[2, 0]]);
        expect(listener.mock.results[0]?.value).toBe(true);
        history.undo();
        expect(history.get()).toBe(0);
        expect(history.canUndo()).toBe(false);
    });

    it("adds no step for a group that ends where it started", () => {
        const history = createHistory({ initialValue: 0 });
        history.set(1);
        history.undo();

        history.group(() => {
            history.set(5);
            history.set(0);
        });

        expect(history.canUndo()).toBe(false);
        expect(history.canRedo()).toBe(true);
    });

    it("keeps what a failed group changed as one step", () => {
        const history = createHistory({ initialValue: 0 });
        expect(() =>
            history.group(() => {
                history.set(1);
                history.undo();
            }),
        ).toThrow("inside group");

        expect(history.get()).toBe(1);
        history.undo();
        expect(history.get()).toBe(0);
    });

    it("keeps its steps when a listener throws", () => {
        const history = createHistory({ initialValue: 0 });
        history.subscribe(() => {
            throw new Error("bad");
        });

        expect(() => history.set(1)).toThrow("bad");
        expect(() => history.undo()).toThrow("bad");

        expect(history.get()).toBe(0);
        expect(history.canRedo()).toBe(true);
    });

    it("forgets the steps of a group that clear is called in", () => {
        const history = createHistory({ initialValue: 0 });
        history.set(1);
        history.group(() => {
            history.set(2);
            history.group(() => history.clear());
        });
        expect(history.canUndo()).toBe(false);

        history.group(() => {
            history.set(3);
            history.clear();
            history.set(4);
        });
        history.undo();

        expect(history.get()).toBe(3);
        expect(history.canUndo()).toBe(false);
    });

    it("waits for a value", async () => {
        const history = createHistory({ initialValue: 0 });
        const one = history.waitFor((value) => value === 1);
        history.set(1);

        await expect(one).resolves.toBe(1);
    });

    it.each([0, -1, 1.5, Number.NaN])("refuses a size of %s", (size) => {
        expect(() =>
            createHistory({ initialValue: 0, maximumSize: size }),
        ).toThrow(
            new RangeError(
                `createHistory: maximumSize must be a positive integer or Infinity, received ${size}`,
            ),
        );
    });
});
