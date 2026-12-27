import { describe, expect, it } from "vitest";
import * as statePackage from "./index.js";

/**
 * The input sweep: every export is called with awkward values its types
 * allow. A call may only return, resolve, or say with a `RangeError` which
 * count it cannot use.
 *
 * A new export needs one entry in `sweeps`; the first test fails until it
 * has one.
 */

const names = ["", "__proto__", "constructor", "toString", "x".repeat(10_000)];
const counts = [1, 2, Infinity, 0, -1, 1.5, Number.NaN];
const values = [undefined, null, 0, Number.NaN, "", "\uD800", [], {}];

const nothing = (): undefined => undefined;

/** One use of each export with awkward values, keyed by its name. */
const sweeps: Record<string, () => unknown> = {
    batchUpdates: () =>
        values.map((value) => statePackage.batchUpdates(() => value)),
    createComputedValue: () =>
        values.map((value) => {
            const source = statePackage.createObservableValue({
                initialValue: value,
            });
            const computed = statePackage.createComputedValue({
                sources: [source],
                compute: (input) => input,
            });
            computed.subscribe(nothing)();

            return [
                computed.get(),
                statePackage
                    .createComputedValue({
                        sources: [],
                        compute: () => value,
                    })
                    .get(),
            ];
        }),
    createEventEmitter: () => {
        const emitter =
            statePackage.createEventEmitter<Record<string, unknown>>();
        for (const name of names) {
            void emitter.waitFor(name, { filter: () => false }).catch(nothing);
            emitter.off(name, nothing);
            emitter.on(name, nothing);
            for (const value of values) emitter.emit(name, value);
            emitter.clear(name);
        }
        emitter.clear();

        return emitter.listenerCount();
    },
    createHistory: () =>
        counts.map((maximumSize) =>
            useCounted(() => {
                const history = statePackage.createHistory<unknown>({
                    initialValue: 0,
                    maximumSize,
                });
                for (const value of values) history.set(value);
                history.undo();
                history.redo();
                history.group(nothing);
                history.clear();
            }),
        ),
    createObservableValue: () =>
        values.map((value) => {
            const observable = statePackage.createObservableValue({
                initialValue: value,
            });
            observable.subscribe(nothing);
            observable.set(value);

            return observable.get();
        }),
    createSelector: () =>
        values.map((value) =>
            statePackage.createSelector({
                selectors: [(state: unknown) => state],
                combine: (state) => state,
            })(value),
        ),
    createStateMachine: () =>
        names.flatMap((type) =>
            values.map((value) => {
                const machine = statePackage.createStateMachine<
                    "a" | "b",
                    unknown,
                    { type: string }
                >({
                    initialState: "a",
                    initialContext: value,
                    states: {
                        a: {
                            on: {
                                [type]: [
                                    { target: "b", guard: () => false },
                                    { target: "b", action: () => value },
                                ],
                            },
                            onExit: ({ context }) => context,
                        },
                        b: { on: { [type]: "a" }, onEnter: () => value },
                    },
                });
                machine.subscribe(nothing);
                const couldSend = machine.can({ type });
                machine.send({ type });
                machine.send({ type });
                machine.send({ type: "other" });

                return [couldSend, machine.getContext(), machine.matches()];
            }),
        ),
    createStore: () =>
        names.map((name) => {
            const store = statePackage.createStore<Record<string, unknown>>({
                initialState: {},
            });
            store.setState({ [name]: 1 });
            store.setState(JSON.parse('{"__proto__":{"polluted":true}}'));
            expect(({} as { polluted?: boolean }).polluted).toBeUndefined();

            return store.getState();
        }),
    getNextState: () =>
        names.map((type) =>
            statePackage.getNextState({
                definition: { initialState: "a", states: { a: { on: {} } } },
                state: type as "a",
                context: undefined,
                event: { type },
            }),
        ),
    iterateEvents: () =>
        counts.map((maximumBuffered) =>
            useCounted(() => {
                const iterator = statePackage.iterateEvents({
                    source: new EventTarget(),
                    name: "",
                    maximumBuffered,
                });
                void iterator.return?.();
            }),
        ),
    listenOnce: () =>
        names.map((name) => {
            const target = new EventTarget();
            const waits = [AbortSignal.abort(), undefined].map((signal) =>
                statePackage
                    .listenOnce({
                        target,
                        name,
                        rejectNames: names,
                        filter: () => true,
                        ...(signal && { signal }),
                    })
                    .catch(nothing),
            );
            target.dispatchEvent(new Event(name));

            return waits;
        }),
    persistStore: () =>
        ["", "null", "1", "[]", "{", '{"version":1}', '{"version":1,"state":7}']
            .concat(names)
            .map((text) => {
                const store = statePackage.createStore({
                    initialState: { count: 0 },
                });
                statePackage.persistStore({
                    store,
                    storage: {
                        getItem: () => text,
                        setItem: nothing,
                        removeItem: nothing,
                    },
                    key: text,
                    onError: nothing,
                });
                expect(store.getState()).toEqual({ count: 0 });
                store.setState({ count: 1 });

                return store.getState();
            }),
};

const functionNames = Object.entries(statePackage)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("input sweep", () => {
    it("has a sweep for every export", () => {
        expect(Object.keys(sweeps).sort()).toEqual(functionNames);
    });

    it.each(functionNames)("%s takes awkward values", (name) => {
        expect(() => sweeps[name]!()).not.toThrow();
    });
});

/** Runs a call that may only refuse a count with a `RangeError`. */
function useCounted(run: () => void): void {
    try {
        run();
    } catch (error) {
        expect(error).toBeInstanceOf(RangeError);
    }
}
