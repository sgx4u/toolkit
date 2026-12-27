import { describe, expect, it, vi } from "vitest";
import { createStore } from "./create-store.js";

/** The state of the tests. */
type CartType = { items: string[]; coupon: string; note?: string | undefined };

const initialState: CartType = { items: [], coupon: "" };

describe("createStore", () => {
    it("merges fields into a new state and tells listeners", () => {
        const store = createStore({ initialState });
        const listener = vi.fn();
        store.subscribe(listener);

        store.setState({ coupon: "A" });
        store.setState((state) => ({ items: [...state.items, "pen"] }));

        expect(store.getState()).toEqual({ items: ["pen"], coupon: "A" });
        expect(listener).toHaveBeenCalledTimes(2);
        expect(listener.mock.calls[0]).toEqual([
            { items: [], coupon: "A" },
            initialState,
        ]);
        expect(initialState).toEqual({ items: [], coupon: "" });
    });

    it("keeps the state object when nothing differs", () => {
        const store = createStore({ initialState });
        const listener = vi.fn();
        store.subscribe(listener);

        store.setState({ coupon: "", items: initialState.items });
        store.setState((state) => state);
        store.setState({});

        expect(store.getState()).toBe(initialState);
        expect(listener).not.toHaveBeenCalled();

        store.setState({ note: undefined });
        expect(listener).toHaveBeenCalledTimes(1);
    });

    it("replaces a state that is not a plain object", () => {
        const store = createStore<number[]>({ initialState: [1, 2] });

        store.setState([3]);

        expect(store.getState()).toEqual([3]);
    });

    it("goes back to the initial state", () => {
        const store = createStore({ initialState });
        store.setState({ note: "gift" });

        store.reset();

        expect(store.getState()).toBe(initialState);
    });

    it("selects a part that is only told of its own changes", () => {
        const store = createStore({ initialState });
        const coupon = store.select((state) => state.coupon);
        const names = store.select(
            (state) => state.items.map((item) => item.toUpperCase()),
            (left, right) => left.join() === right.join(),
        );
        const listener = vi.fn();
        const nameListener = vi.fn();
        coupon.subscribe(listener);
        names.subscribe(nameListener);

        store.setState({ items: [] });
        store.setState({ coupon: "B" });

        expect(listener.mock.calls).toEqual([["B", ""]]);
        expect(nameListener).not.toHaveBeenCalled();
    });

    it("keeps the contract of useSyncExternalStore", () => {
        // React takes both functions alone, reads a snapshot twice in a row
        // and passes a callback that reads nothing from its arguments.
        const {
            subscribe,
            getState: getSnapshot,
            setState,
        } = createStore({
            initialState,
        });
        const snapshots: CartType[] = [];
        const unsubscribe = subscribe(() => snapshots.push(getSnapshot()));

        expect(getSnapshot()).toBe(getSnapshot());
        setState({ coupon: "C" });

        expect(snapshots).toEqual([getSnapshot()]);
        expect(snapshots[0]).toBe(getSnapshot());
        unsubscribe();
        setState({ coupon: "D" });
        expect(snapshots).toHaveLength(1);
    });

    it("waits for a state", async () => {
        const store = createStore({ initialState });
        const signedIn = store.waitFor((state) => state.coupon !== "");

        store.setState({ coupon: "E" });

        await expect(signedIn).resolves.toMatchObject({ coupon: "E" });
    });

    it("gives what a listener of the store or of a part throws to onError", () => {
        const onError = vi.fn();
        const store = createStore({ initialState, onError });
        const fail = (): never => {
            throw new Error("bad");
        };
        store.subscribe(fail);
        store.select((state) => state.coupon).subscribe(fail);

        store.setState({ coupon: "F" });

        expect(onError).toHaveBeenCalledTimes(2);
    });
});
