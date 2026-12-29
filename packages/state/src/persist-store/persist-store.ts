import { isPlainObject } from "@sgx4u/object";
import { isThenable } from "../utils/listener.util.js";
import type {
    PersistErrorContextType,
    PersistentStorageType,
    PersistStoreArgumentsType,
    StorePersistenceType,
} from "./persist-store.type.js";

/** Saves the newest text, one write at a time. */
type TextWriterType = {
    /** Sets what the storage holds, or `undefined` when that is not known. */
    setStored: (text: string | null | undefined) => void;
    /** Saves `text`, or removes the item for `null`. */
    write: (text: string | null) => void;
    /** Resolves when no write runs or waits. */
    whenIdle: () => Promise<void>;
};

/**
 * Loads the saved state of a store and saves its changes from then on.
 *
 * With a storage that answers at once, such as `localStorage`, the state is
 * loaded when this returns. With one that answers later, wait for `loaded`: a
 * field that holds another value when the load ends than at the start keeps
 * it, and the other fields are loaded. Loading merges the saved fields into
 * the state, one level deep.
 *
 * Every change is saved as one text that holds the `version` and the `fields`.
 * While a save runs, only the newest state waits for the next one. A failure
 * never reaches the code that changed the store: it goes to `onError`, the
 * store keeps its state, and the next change of a saved field tries again.
 * A change that `onError` makes, such as recording the error in the store, is
 * not saved by itself: after a failed save that try could fail and repeat
 * without end, and after a failed load it would replace the saved state. It
 * is saved with the next change of a saved field.
 *
 * When the storage cannot be read, or its text cannot be used, the store keeps
 * its state and the storage is left as it is until a saved field changes. That
 * change is saved over what the storage holds, so the saved state is replaced.
 *
 * `JSON.stringify` writes a `Date` as text, and a `Map` or a class instance as
 * a plain object. It leaves out a field that is `undefined`, which then loads
 * with the value the store started with; use `null` for "no value". Give
 * `stringify` and `parse` when the state is or holds such a value.
 *
 * @throws What `onError` throws when a storage that answers at once fails.
 * When the save of one that answers later fails, it is an unhandled rejection.
 * @example
 * const settings = createStore({ initialState: { theme: "light", isOpen: false } });
 * const persistence = persistStore({
 *     store: settings,
 *     storage: () => localStorage,
 *     key: "settings",
 *     fields: ["theme"],
 *     onError: (error) => console.warn(error),
 * });
 * settings.setState({ theme: "dark" });
 * localStorage.getItem("settings"); // '{"version":1,"state":{"theme":"dark"}}'
 * persistence.stop();
 * @see {@link createStore} Creates the store.
 */
export function persistStore<State extends object>({
    store,
    storage,
    key,
    onError,
    fields,
    version = 1,
    migrate,
    validate,
    stringify = JSON.stringify,
    parse = JSON.parse,
}: PersistStoreArgumentsType<State>): StorePersistenceType {
    /** Returns the storage, calling the function that gives it. */
    const getStorage = (): PersistentStorageType =>
        typeof storage === "function" ? storage() : storage;
    const startState = store.getState();
    // The newest state that needs no save: loaded, saved, tried, or cleared.
    let handledState = startState;
    let isLoading = true;
    let isStopped = false;
    let isReporting = false;

    /**
     * Gives an error to `onError`. A change that it makes is not saved: a save
     * could fail again, without end, or replace a saved state that could not be
     * loaded.
     */
    const report = (error: unknown, context: PersistErrorContextType): void => {
        isReporting = true;
        try {
            onError(error, context);
        } finally {
            isReporting = false;
            handledState = store.getState();
        }
    };
    const writer = createTextWriter({
        getStorage,
        key,
        onError: (error) => report(error, { step: "save" }),
    });
    /** Reports whether a saved field differs from the handled state. */
    const isSaveNeeded = (): boolean => {
        const state = store.getState();

        return (
            state !== handledState &&
            fields?.every((field) =>
                Object.is(state[field], handledState[field]),
            ) !== true
        );
    };

    /** Writes the saved fields of the current state. */
    const save = (): void => {
        handledState = store.getState();
        let text: string | undefined;
        try {
            const state = pickFields(handledState, fields);
            text = stringify({ version, state });
            if (text === undefined) {
                throw new Error("persistStore: stringify returned no text");
            }
        } catch (error) {
            report(error, { step: "save" });

            return;
        }

        writer.write(text);
    };
    const unsubscribe = store.subscribe(() => {
        // An earlier listener of the same round may have called `stop`.
        if (isStopped || isLoading || isReporting) return;
        if (isSaveNeeded()) save();
    });
    /** Ends the loading, and saves the state when `isChanged`. */
    const endLoad = (isChanged: boolean): void => {
        // `clear` or `stop` was called while the load was reported.
        if (!isLoading) return;
        isLoading = false;
        if (isChanged) save();
    };
    /** Reports a storage that could not be read, or a text of no use. */
    const failLoad = (error: unknown, text?: string): void => {
        const isChanged = isSaveNeeded();
        try {
            report(error, {
                step: "load",
                ...(text !== undefined && { text }),
            });
        } finally {
            // Also when `onError` throws, so that later changes are saved.
            endLoad(isChanged);
        }
    };
    /** Loads the text that the storage gave into the store. */
    const finishLoad = (text: string | null | undefined): void => {
        // `clear` or `stop` was called before the storage answered.
        if (!isLoading) return;
        writer.setStored(text ?? null);
        if (typeof text !== "string") {
            endLoad(isSaveNeeded());

            return;
        }

        let saved: Partial<State>;
        try {
            const data = readState<State>({
                text,
                version,
                migrate,
                validate,
                parse,
            });
            if (getKind(data) !== getKind(startState)) {
                throw new Error(
                    "persistStore: the saved state is not of the kind of the state",
                );
            }

            saved = isPlainObject(data) ? pickFields(data, fields) : data;
        } catch (error) {
            failLoad(error, text);

            return;
        }
        try {
            store.setState((state) =>
                dropChangedFields({ saved, state, startState }),
            );
        } catch (error) {
            // A listener of the store threw; the state is loaded.
            report(error, { step: "load" });
        } finally {
            // Saved again, as it may have been migrated.
            endLoad(true);
        }
    };

    /** Reads the storage, and returns a promise when it answers later. */
    const startLoad = (): Promise<void> | undefined => {
        let text;
        try {
            text = getStorage().getItem(key);
        } catch (error) {
            failLoad(error);

            return undefined;
        }

        if (isThenable(text)) {
            return Promise.resolve(text).then(finishLoad, (error: unknown) => {
                // After `clear` or `stop` the answer does not matter.
                if (isLoading) failLoad(error);
            });
        }

        finishLoad(text);

        return undefined;
    };
    const loaded = startLoad() ?? Promise.resolve();

    return {
        loaded,
        waitForSave: () => loaded.then(writer.whenIdle),
        clear: () => {
            isLoading = false;
            // A change before this call must not be saved after the removal.
            handledState = store.getState();
            // Another tab may have written it, so what was read does not count.
            writer.setStored(undefined);
            writer.write(null);

            return writer.whenIdle();
        },
        stop: () => {
            isLoading = false;
            isStopped = true;
            unsubscribe();
        },
    };
}

/** Creates the writer of one item. A failed write goes to `onError`. */
function createTextWriter({
    getStorage,
    key,
    onError,
}: {
    getStorage: () => PersistentStorageType;
    key: string;
    onError: (error: unknown) => void;
}): TextWriterType {
    // `undefined` until it is known what the storage holds.
    let stored: string | null | undefined;
    let wanted: string | null = null;
    let running: Promise<void> | undefined;

    /** Writes the wanted text, unless a write runs or the storage holds it. */
    const start = (): void => {
        if (running !== undefined || wanted === stored) return;
        const text = wanted;
        stored = undefined;
        try {
            const storage = getStorage();
            const result =
                text === null
                    ? storage.removeItem(key)
                    : storage.setItem(key, text);
            if (!isThenable(result)) {
                stored = text;

                return;
            }

            running = Promise.resolve(result)
                .then(() => {
                    stored = text;
                }, onError)
                .finally(() => {
                    running = undefined;
                    if (wanted !== text) start();
                });
        } catch (error) {
            onError(error);
        }
    };

    return {
        setStored: (text) => {
            stored = text;
        },
        write: (text) => {
            wanted = text;
            start();
        },
        whenIdle: async () => {
            while (running !== undefined) await running;
        },
    };
}

/** The given fields of `value`, or `value` itself when it is a list. */
function pickFields<State extends object>(
    value: State,
    fields: readonly (keyof State)[] | undefined,
): State {
    if (fields === undefined || Array.isArray(value)) return value;

    return Object.fromEntries(
        fields
            .filter((field) => Object.hasOwn(value, field))
            .map((field) => [field, value[field]]),
    ) as State;
}

/** Reads the fields of a saved text, and throws when they cannot be used. */
function readState<State extends object>({
    text,
    version,
    migrate,
    validate,
    parse,
}: {
    text: string;
    version: number;
    migrate: PersistStoreArgumentsType<State>["migrate"];
    validate: PersistStoreArgumentsType<State>["validate"];
    parse: (text: string) => unknown;
}): State {
    const saved = parse(text) as
        { version?: unknown; state?: unknown } | null | undefined;
    if (typeof saved?.version !== "number") {
        throw new Error("persistStore: the saved text is not a saved state");
    }

    let data = saved.state;
    if (saved.version !== version) {
        if (migrate === undefined) {
            throw new Error(
                `persistStore: the saved state has version ${saved.version}, not ${version}, and there is no migrate`,
            );
        }

        data = migrate({ data, version: saved.version });
    }
    if (validate !== undefined) data = validate(data);

    return data as State;
}

/** What `value` is, as far as loading it as the state goes. */
function getKind(value: unknown): "plain" | "list" | "other" | undefined {
    if (typeof value !== "object" || value === null) return undefined;
    if (Array.isArray(value)) return "list";

    return isPlainObject(value) ? "plain" : "other";
}

/**
 * The saved state without the fields that changed since `startState`. A state
 * that is not a plain object is loaded whole, or not at all when it changed.
 */
function dropChangedFields<State extends object>({
    saved,
    state,
    startState,
}: {
    saved: Partial<State>;
    state: State;
    startState: State;
}): Partial<State> {
    if (state === startState) return saved;
    if (!isPlainObject(state) || !isPlainObject(saved)) return state;

    return Object.fromEntries(
        Object.entries(saved).filter(([field]) =>
            Object.is(
                state[field as keyof State],
                startState[field as keyof State],
            ),
        ),
    ) as Partial<State>;
}
