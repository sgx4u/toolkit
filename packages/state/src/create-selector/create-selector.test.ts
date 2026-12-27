import { describe, expect, it, vi } from "vitest";
import { createSelector } from "./create-selector.js";

/** The state of the tests. */
type StateType = { todos: string[]; done: string[]; theme: string };

describe("createSelector", () => {
    it("combines again only when a picked part differs", () => {
        const combine = vi.fn((todos: string[], done: string[]) =>
            todos.filter((todo) => !done.includes(todo)),
        );
        const selectOpen = createSelector({
            selectors: [
                (state: StateType) => state.todos,
                (state: StateType) => state.done,
            ],
            combine,
        });
        const state = { todos: ["a", "b"], done: ["a"], theme: "dark" };

        const first = selectOpen(state);
        expect(first).toEqual(["b"]);
        expect(selectOpen(state)).toBe(first);
        expect(selectOpen({ ...state, theme: "light" })).toBe(first);
        expect(combine).toHaveBeenCalledTimes(1);

        expect(selectOpen({ ...state, done: [] })).toEqual(["a", "b"]);
        expect(combine).toHaveBeenCalledTimes(2);
    });

    it("combines again after it threw", () => {
        let isBroken = true;
        const select = createSelector({
            selectors: [(state: { count: number }) => state.count],
            combine: (count) => {
                if (isBroken) throw new Error("broken");
                return count;
            },
        });
        const state = { count: 1 };

        expect(() => select(state)).toThrow("broken");
        isBroken = false;
        expect(select(state)).toBe(1);
    });
});
