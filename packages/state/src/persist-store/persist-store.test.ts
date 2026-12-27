import { describe, expect, it, vi } from "vitest";
import { batchUpdates } from "../batch-updates/batch-updates.js";
import { createObservableValue } from "../create-observable-value/create-observable-value.js";
import { createStore } from "../create-store/create-store.js";
import type { StoreType } from "../create-store/create-store.type.js";
import { persistStore } from "./persist-store.js";
import type {
    PersistentStorageType,
    PersistStoreArgumentsType,
} from "./persist-store.type.js";

type SettingsType = { theme: string; size: number };

const initialState: SettingsType = { theme: "light", size: 1 };

/** A storage that answers at once, like `localStorage`. */
function createMemoryStorage(text?: string): {
    storage: PersistentStorageType;
    items: Map<string, string>;
    writes: string[];
} {
    const items = new Map<string, string>();
    const writes: string[] = [];
    if (text !== undefined) items.set("key", text);

    return {
        items,
        writes,
        storage: {
            getItem: (key) => items.get(key) ?? null,
            setItem: (key, value) => {
                writes.push(value);
                items.set(key, value);
            },
            removeItem: (key) => items.delete(key),
        },
    };
}

/** A storage whose calls end when `answer` is called, in order. */
function createSlowStorage(text: string | null = null): {
    storage: PersistentStorageType;
    calls: string[];
    answer: (error?: Error) => Promise<void>;
} {
    const waiting: ((error?: Error) => void)[] = [];
    const calls: string[] = [];
    const wait = <Value>(call: string, value: Value): Promise<Value> => {
        calls.push(call);

        return new Promise((resolve, reject) => {
            waiting.push((error) => (error ? reject(error) : resolve(value)));
        });
    };

    return {
        calls,
        storage: {
            getItem: () => wait("get", text),
            setItem: (_key, value) => wait(`set ${value}`, undefined),
            removeItem: () => wait("remove", undefined),
        },
        answer: async (error) => {
            waiting.shift()?.(error);
            await new Promise((resolve) => setTimeout(resolve));
        },
    };
}

/** Links a new settings store to `storage`. */
function persistSettings(
    storage: PersistStoreArgumentsType<SettingsType>["storage"],
    options: Partial<Parameters<typeof persistStore<SettingsType>>[0]> = {},
): {
    store: StoreType<SettingsType>;
    persistence: ReturnType<typeof persistStore>;
    onError: ReturnType<typeof vi.fn>;
} {
    const store = createStore({ initialState });
    const onError = vi.fn();
    const persistence = persistStore({
        store,
        storage,
        key: "key",
        onError,
        ...options,
    });

    return { store, persistence, onError };
}

const saved = (state: unknown, version = 1): string =>
    JSON.stringify({ version, state });

describe("persistStore", () => {
    it("saves changes and loads them into a new store at once", () => {
        const { storage, items } = createMemoryStorage();
        const first = persistSettings(storage);
        expect(items.size).toBe(0);
        first.store.setState({ theme: "dark" });
        expect(items.get("key")).toBe(saved({ theme: "dark", size: 1 }));

        const second = persistSettings(() => storage);
        expect(second.store.getState()).toEqual({ theme: "dark", size: 1 });
        second.store.reset();
        expect(items.get("key")).toBe(saved(initialState));
        expect(second.onError).not.toHaveBeenCalled();
    });

    it("saves and loads the chosen fields only", () => {
        const { storage, items, writes } = createMemoryStorage(
            saved({ theme: "dark", size: 9, old: true }),
        );
        const { store } = persistSettings(storage, { fields: ["theme"] });
        expect(store.getState()).toEqual({ theme: "dark", size: 1 });
        expect(writes).toEqual([saved({ theme: "dark" })]);
        store.setState({ size: 2 });
        expect(writes).toHaveLength(1);
        store.setState({ theme: "blue", size: 3 });
        expect(items.get("key")).toBe(saved({ theme: "blue" }));
    });

    it("keeps the start value of a field that was not saved", () => {
        const { storage } = createMemoryStorage(saved({ theme: "dark" }));
        const { store } = persistSettings(storage, {
            fields: ["theme", "size"],
        });
        expect(store.getState()).toEqual({ theme: "dark", size: 1 });
    });

    it("does not write a loaded state again", () => {
        const { storage, writes } = createMemoryStorage(
            saved({ theme: "dark", size: 1 }),
        );
        persistSettings(storage);
        expect(writes).toEqual([]);
    });

    it("migrates and then validates data of another version", () => {
        const { storage, items } = createMemoryStorage(
            saved({ color: "dark" }, 1),
        );
        const validate = vi.fn((data: unknown) => data as SettingsType);
        const { store } = persistSettings(storage, {
            version: 2,
            migrate: ({ data, version }) => ({
                theme: (data as { color: string }).color,
                size: version,
            }),
            validate,
        });
        expect(store.getState()).toEqual({ theme: "dark", size: 1 });
        expect(validate).toHaveBeenCalledWith({ theme: "dark", size: 1 });
        expect(items.get("key")).toBe(saved({ theme: "dark", size: 1 }, 2));
    });

    it.each([
        ["damaged text", "{", {}],
        ["other text", "7", {}],
        ["no state", '{"version":1}', {}],
        ["a list", saved([1]), {}],
        ["another version", saved({ theme: "dark" }, 2), {}],
        [
            "a failing migration",
            saved({ theme: "dark" }, 2),
            {
                migrate: (): never => {
                    throw new Error("no");
                },
            },
        ],
        [
            "data that is not valid",
            saved({ theme: 7 }),
            {
                validate: (): never => {
                    throw new Error("no");
                },
            },
        ],
    ])("keeps the state and the text for %s", (_name, text, options) => {
        const { storage, items } = createMemoryStorage(text);
        const { store, onError } = persistSettings(storage, options);
        expect(store.getState()).toBe(initialState);
        expect(items.get("key")).toBe(text);
        expect(onError).toHaveBeenCalledExactlyOnceWith(expect.any(Error), {
            step: "load",
            text,
        });
        store.setState({ size: 2 });
        expect(items.get("key")).toBe(saved({ theme: "light", size: 2 }));
    });

    it("goes on when the storage throws and tries again", () => {
        const { storage, items } = createMemoryStorage();
        let isBlocked = true;
        const { store, onError } = persistSettings(() => {
            if (isBlocked) throw new Error("blocked");

            return storage;
        });
        store.setState({ size: 2 });
        expect(onError.mock.calls.map(([, context]) => context)).toEqual([
            { step: "load" },
            { step: "save" },
        ]);
        expect(store.getState().size).toBe(2);
        isBlocked = false;
        store.setState({ size: 3 });
        expect(items.get("key")).toBe(saved({ theme: "light", size: 3 }));
    });

    it("reports a state that cannot be written", () => {
        const { storage } = createMemoryStorage();
        const store = createStore<{ self?: unknown }>({ initialState: {} });
        const onError = vi.fn();
        persistStore({ store, storage, key: "key", onError });
        const state: { self?: unknown } = {};
        state.self = state;
        store.setState(state);
        expect(onError).toHaveBeenCalledWith(expect.any(TypeError), {
            step: "save",
        });
    });

    it("keeps a change made before a slow load ends", async () => {
        const { storage, calls, answer } = createSlowStorage(
            saved({ theme: "dark", size: 9 }),
        );
        const { store, persistence } = persistSettings(storage);
        store.setState({ size: 5 });
        expect(calls).toEqual(["get"]);
        await answer();
        await persistence.loaded;
        expect(store.getState()).toEqual({ theme: "dark", size: 5 });
        expect(calls[1]).toBe(`set ${saved({ theme: "dark", size: 5 })}`);
    });

    it("saves a change made before a slow load that fails or is empty", async () => {
        for (const error of [undefined, new Error("offline")]) {
            const { storage, calls, answer } = createSlowStorage();
            const { store, persistence, onError } = persistSettings(storage);
            store.setState({ size: 5 });
            await answer(error);
            await persistence.loaded;
            expect(calls[1]).toBe(`set ${saved({ theme: "light", size: 5 })}`);
            expect(onError).toHaveBeenCalledTimes(error ? 1 : 0);
        }
    });

    it("writes one text at a time and then the newest", async () => {
        const { storage, calls, answer } = createSlowStorage();
        const { store, persistence, onError } = persistSettings(storage);
        await answer();
        for (const size of [2, 3, 4]) store.setState({ size });
        let isSaved = false;
        const saving = persistence.waitForSave().then(() => {
            isSaved = true;
        });
        await answer(new Error("full"));
        expect(isSaved).toBe(false);
        await answer();
        await saving;
        expect(calls).toEqual([
            "get",
            `set ${saved({ theme: "light", size: 2 })}`,
            `set ${saved({ theme: "light", size: 4 })}`,
        ]);
        expect(onError).toHaveBeenCalledExactlyOnceWith(expect.any(Error), {
            step: "save",
        });
    });

    it("clears the saved state, also while it loads", async () => {
        const { storage, items } = createMemoryStorage(saved({ size: 7 }));
        const { store, persistence } = persistSettings(storage);
        await persistence.clear();
        expect(items.size).toBe(0);
        expect(store.getState().size).toBe(7);
        store.setState({ size: 8 });
        expect(items.size).toBe(1);

        const slow = createSlowStorage(saved({ size: 7 }));
        const other = persistSettings(slow.storage);
        const clearing = other.persistence.clear();
        await slow.answer();
        await slow.answer();
        await clearing;
        expect(slow.calls).toEqual(["get", "remove"]);
        expect(other.store.getState()).toBe(initialState);
    });

    it("stops loading and saving", async () => {
        const { storage, calls, answer } = createSlowStorage(
            saved({ size: 7 }),
        );
        const { store, persistence } = persistSettings(storage);
        persistence.stop();
        store.setState({ theme: "dark" });
        await answer();
        await persistence.loaded;
        expect(store.getState()).toEqual({ theme: "dark", size: 1 });
        expect(calls).toEqual(["get"]);
    });

    it("saves a state that is not a plain object whole", () => {
        const { storage, items } = createMemoryStorage(saved(["a"]));
        const store = createStore<string[]>({ initialState: [] });
        const onError = vi.fn();
        persistStore({ store, storage, key: "key", onError });
        expect(store.getState()).toEqual(["a"]);
        store.setState((list) => [...list, "b"]);
        expect(items.get("key")).toBe(saved(["a", "b"]));
        expect(onError).not.toHaveBeenCalled();
    });

    it.each(['{"version":1}', saved(null), saved(7), saved("abc"), saved({})])(
        "does not load %s as a list",
        (text) => {
            const { storage } = createMemoryStorage(text);
            const store = createStore({ initialState: ["a"] });
            const onError = vi.fn();
            persistStore({ store, storage, key: "key", onError });
            expect(store.getState()).toEqual(["a"]);
            expect(onError).toHaveBeenCalledOnce();
        },
    );

    it("saves only the chosen fields of a class and loads what parse makes", () => {
        class Settings {
            constructor(
                public theme: string,
                public token: string,
            ) {}
        }
        const { storage, items } = createMemoryStorage();
        const onError = vi.fn();
        const options = {
            storage,
            key: "key",
            fields: ["theme"] as const,
            onError,
            validate: (data: unknown) =>
                new Settings((data as { theme: string }).theme, ""),
        };
        const store = createStore({ initialState: new Settings("light", "") });
        persistStore({ store, ...options });
        store.setState(new Settings("dark", "secret"));
        expect(items.get("key")).toBe(saved({ theme: "dark" }));

        const next = createStore({ initialState: new Settings("light", "") });
        persistStore({ store: next, ...options });
        expect(next.getState()).toEqual(new Settings("dark", ""));
        expect(onError).not.toHaveBeenCalled();
    });

    it("reports a removal that fails as a save and keeps the text", async () => {
        const { storage, items } = createMemoryStorage(saved({ size: 7 }));
        const failure = new Error("blocked");
        storage.removeItem = () => {
            throw failure;
        };
        const { persistence, onError } = persistSettings(storage);
        const text = items.get("key");
        await persistence.clear();
        expect(onError).toHaveBeenCalledExactlyOnceWith(failure, {
            step: "save",
        });
        expect(items.get("key")).toBe(text);
    });

    it("clears a state that another tab saved", async () => {
        const { storage, items } = createMemoryStorage();
        const { persistence } = persistSettings(storage);
        items.set("key", saved({ theme: "dark" }));
        await persistence.clear();
        expect(items.size).toBe(0);
    });

    it("keeps a list that changed before a slow load ends", async () => {
        const { storage, answer } = createSlowStorage(saved(["a"]));
        const store = createStore<string[]>({ initialState: [] });
        persistStore({ store, storage, key: "key", onError: vi.fn() });
        store.setState(["b"]);
        await answer();
        expect(store.getState()).toEqual(["b"]);
    });

    it("loads the state and reports a listener that throws on it", () => {
        const { storage, items } = createMemoryStorage(saved({ size: 7 }));
        const store = createStore({ initialState });
        const failure = new Error("listener");
        store.subscribe(() => {
            throw failure;
        });
        const onError = vi.fn();
        persistStore({ store, storage, key: "key", onError });
        expect(store.getState()).toEqual({ theme: "light", size: 7 });
        expect(onError).toHaveBeenCalledExactlyOnceWith(failure, {
            step: "load",
        });
        expect(items.get("key")).toBe(saved({ theme: "light", size: 7 }));
    });

    it("reports a validate that clears the saved state and throws", async () => {
        const { storage, calls, answer } = createSlowStorage(saved({}));
        const failure = new Error("invalid");
        const { persistence, onError } = persistSettings(storage, {
            validate: () => {
                void persistence.clear();
                throw failure;
            },
        });
        await answer();
        await answer();
        await persistence.loaded;
        expect(calls).toEqual(["get", "remove"]);
        expect(onError).toHaveBeenCalledExactlyOnceWith(failure, {
            step: "load",
            text: saved({}),
        });
    });

    it("uses the given stringify and parse", () => {
        const { storage, items } = createMemoryStorage();
        const store = createStore({ initialState: { at: new Date(0) } });
        const options = {
            storage,
            key: "key",
            onError: vi.fn(),
            stringify: JSON.stringify,
            parse: (text: string): unknown =>
                JSON.parse(text, (name, value: unknown) =>
                    name === "at" ? new Date(value as string) : value,
                ),
        };
        persistStore({ store, ...options });
        store.setState({ at: new Date(5) });
        expect(items.size).toBe(1);
        const next = createStore({ initialState: { at: new Date(0) } });
        persistStore({ store: next, ...options });
        expect(next.getState().at).toEqual(new Date(5));
    });

    it("reports a stringify that gives no text and keeps the saved one", () => {
        const { storage, items } = createMemoryStorage();
        let isWritable = true;
        const { store, onError } = persistSettings(storage, {
            stringify: (value) =>
                isWritable ? JSON.stringify(value) : undefined,
        });
        store.setState({ size: 2 });
        isWritable = false;
        store.setState({ size: 3 });

        expect(items.get("key")).toBe(saved({ theme: "light", size: 2 }));
        expect(onError).toHaveBeenCalledExactlyOnceWith(expect.any(Error), {
            step: "save",
        });
    });

    it("writes a change that already waits when stop is called", async () => {
        const { storage, calls, answer } = createSlowStorage();
        const { store, persistence } = persistSettings(storage);
        await answer();
        store.setState({ size: 2 });
        store.setState({ size: 3 });
        persistence.stop();
        await answer();
        await answer();

        expect(calls[2]).toBe(`set ${saved({ theme: "light", size: 3 })}`);
    });

    it("replaces the saved state with the next change when reading fails", async () => {
        const { storage, items } = createMemoryStorage(
            saved({ theme: "dark", size: 9 }),
        );
        const { store, persistence } = persistSettings({
            ...storage,
            getItem: () => Promise.reject(new Error("offline")),
        });
        await persistence.loaded;
        store.setState({ size: 2 });
        expect(items.get("key")).toBe(saved({ theme: "light", size: 2 }));
    });

    it.each(["read", "used"])(
        "goes on saving when onError throws and the text was not %s",
        async (what) => {
            const { storage, calls, answer } = createSlowStorage("{bad");
            const { store, persistence } = persistSettings(storage, {
                onError: () => {
                    throw new Error("handler");
                },
            });
            const loaded = expect(persistence.loaded).rejects.toThrow(
                "handler",
            );
            store.setState({ size: 2 });
            await answer(what === "read" ? new Error("offline") : undefined);
            await loaded;
            expect(calls).toEqual([
                "get",
                `set ${saved({ theme: "light", size: 2 })}`,
            ]);
            await answer();
            store.setState({ size: 3 });
            expect(calls[2]).toBe(`set ${saved({ theme: "light", size: 3 })}`);
        },
    );

    it("goes on saving when onError throws and the storage answers at once", () => {
        const { storage, items } = createMemoryStorage("{bad");
        const store = createStore({ initialState });
        expect(() =>
            persistStore({
                store,
                storage,
                key: "key",
                onError: () => {
                    throw new Error("handler");
                },
            }),
        ).toThrow("handler");
        store.setState({ size: 2 });
        expect(items.get("key")).toBe(saved({ theme: "light", size: 2 }));
    });

    it.each(["clear", "stop"] as const)(
        "does not save after %s by a listener of the loaded state",
        async (method) => {
            const { storage, calls, answer } = createSlowStorage(
                saved({ size: 7 }, 0),
            );
            const store = createStore({ initialState });
            store.subscribe(() => void persistence[method]());
            const persistence = persistStore({
                store,
                storage,
                key: "key",
                onError: vi.fn(),
                migrate: ({ data }) => data as SettingsType,
            });
            await answer();
            await persistence.loaded;
            expect(calls).toEqual(
                method === "clear" ? ["get", "remove"] : ["get"],
            );
        },
    );

    it("stays cleared after a listener added before it resets and clears", () => {
        const { storage, items } = createMemoryStorage();
        const store = createStore({ initialState });
        store.subscribe(({ theme }) => {
            if (theme !== "out") return;
            store.reset();
            void persistence.clear();
        });
        const persistence = persistStore({
            store,
            storage,
            key: "key",
            onError: vi.fn(),
        });
        store.setState({ size: 2 });
        store.setState({ theme: "out" });
        expect(items.size).toBe(0);
        store.setState({ size: 3 });
        expect(items.get("key")).toBe(saved({ theme: "light", size: 3 }));
    });

    it("saves a state set again after a clear in the same batch", () => {
        const { storage, items } = createMemoryStorage();
        const { store, persistence } = persistSettings(storage, {
            fields: ["theme"],
        });
        store.setState({ theme: "dark" });
        batchUpdates(() => {
            store.reset();
            void persistence.clear();
            store.setState({ theme: "dark" });
        });
        expect(items.get("key")).toBe(saved({ theme: "dark" }));
    });

    it("does not save after stop by a listener added before it", () => {
        const { storage, writes } = createMemoryStorage();
        const store = createStore({ initialState });
        store.subscribe(() => persistence.stop());
        const persistence = persistStore({
            store,
            storage,
            key: "key",
            onError: vi.fn(),
        });
        store.setState({ size: 2 });
        expect(writes).toEqual([]);
    });

    it.each([undefined, ["theme"] as const])(
        "keeps an unused text when onError records it, with fields %s",
        async (fields) => {
            const text = saved({ theme: "dark" }, 2);
            const sync = createMemoryStorage(text);
            const slow = createSlowStorage(text);
            for (const storage of [sync.storage, slow.storage]) {
                for (const isBatched of [false, true]) {
                    const store = createStore({ initialState });
                    const link = (): void => {
                        persistStore({
                            store,
                            storage,
                            key: "key",
                            ...(fields && { fields }),
                            onError: () => store.setState({ size: 9 }),
                        });
                    };
                    if (isBatched) batchUpdates(link);
                    else link();
                }
            }
            await slow.answer();
            await slow.answer();
            expect(sync.writes).toEqual([]);
            expect(slow.calls).toEqual(["get", "get"]);
        },
    );

    it.each([
        ["damaged text", "{", undefined],
        ["no text", null, undefined],
        ["a failed read", null, new Error("offline")],
    ])(
        "does not write when only a field that is not saved changed, with %s",
        async (_name, text, error) => {
            const { storage, calls, answer } = createSlowStorage(text);
            const { store, persistence } = persistSettings(storage, {
                fields: ["theme"],
            });
            store.setState({ size: 5 });
            await answer(error);
            await persistence.loaded;
            expect(calls).toEqual(["get"]);
            store.setState({ theme: "dark" });
            expect(calls[1]).toBe(`set ${saved({ theme: "dark" })}`);
        },
    );

    it("loads a field that changed and changed back before the load ends", async () => {
        const { storage, answer } = createSlowStorage(saved({ theme: "dark" }));
        const { store } = persistSettings(storage);
        store.setState({ theme: "blue" });
        store.setState({ theme: "light" });
        await answer();
        expect(store.getState().theme).toBe("dark");
    });

    describe("when onError changes the store", () => {
        type CountType = { a: number; errors: number };

        const persistCounter = (
            storage: PersistStoreArgumentsType<CountType>["storage"],
        ) => {
            const store = createStore({ initialState: { a: 1, errors: 0 } });
            // Stops a runaway retry, so that a failure does not hang the test.
            const onError = vi.fn(() => {
                if (onError.mock.calls.length < 20) {
                    store.setState(({ errors }) => ({ errors: errors + 1 }));
                }
            });
            const persistence = persistStore({
                store,
                storage,
                key: "key",
                onError,
            });

            return { store, persistence, onError };
        };

        it("does not retry a failed save at once", () => {
            const { storage, items } = createMemoryStorage();
            let isFull = true;
            const setItem = vi.fn((key: string, text: string) => {
                if (isFull) throw new Error("full");
                items.set(key, text);
            });
            const { store, onError } = persistCounter({ ...storage, setItem });
            store.setState({ a: 2 });
            expect(setItem).toHaveBeenCalledOnce();
            expect(onError).toHaveBeenCalledOnce();
            expect(store.getState()).toEqual({ a: 2, errors: 1 });
            isFull = false;
            store.setState({ a: 3 });
            expect(items.get("key")).toBe(saved({ a: 3, errors: 1 }));
        });

        it("tries and reports a state that failed once", () => {
            const { storage } = createMemoryStorage();
            const setItem = vi.fn(() => {
                throw new Error("full");
            });
            const store = createStore({ initialState: { a: 1, double: 2 } });
            store.subscribe(({ a }) => store.setState({ double: a * 2 }));
            const onError = vi.fn();
            persistStore({
                store,
                storage: { ...storage, setItem },
                key: "key",
                onError,
            });
            store.setState({ a: 2 });
            expect(setItem.mock.calls).toEqual([
                ["key", saved({ a: 2, double: 4 })],
            ]);
            expect(onError).toHaveBeenCalledOnce();
        });

        it("ends when the storage is blocked from the start", () => {
            const { onError, store } = persistCounter(() => {
                throw new Error("blocked");
            });
            expect(onError.mock.calls.length).toBeLessThan(5);
            const calls = onError.mock.calls.length;
            store.setState({ a: 2 });
            expect(onError).toHaveBeenCalledTimes(calls + 1);
        });

        it("ends when an async storage rejects", async () => {
            const { storage, calls, answer } = createSlowStorage();
            const { store, persistence, onError } = persistCounter(storage);
            await answer();
            store.setState({ a: 2 });
            await answer(new Error("full"));
            await persistence.waitForSave();
            expect(calls).toHaveLength(2);
            expect(onError).toHaveBeenCalledOnce();
            store.setState({ a: 3 });
            expect(calls[2]).toBe(`set ${saved({ a: 3, errors: 1 })}`);
        });
    });

    it.each(["batch", "listener"])(
        "stays cleared after a reset in the same %s",
        (where) => {
            const { storage, items } = createMemoryStorage();
            const { store, persistence } = persistSettings(storage);
            store.setState({ size: 2 });
            const signOut = (): void => {
                store.reset();
                void persistence.clear();
            };
            if (where === "batch") {
                batchUpdates(signOut);
            } else {
                const stop = createObservableValue({ initialValue: 0 });
                stop.subscribe(signOut);
                stop.set(1);
            }
            expect(items.size).toBe(0);
            store.setState({ size: 3 });
            expect(items.get("key")).toBe(saved({ theme: "light", size: 3 }));
        },
    );
});
