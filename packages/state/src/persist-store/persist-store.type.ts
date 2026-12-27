import type { StoreType } from "../create-store/create-store.type.js";

/**
 * A place that keeps texts by key: `localStorage`, `sessionStorage`, the
 * async storage of React Native, or an object of your own. Each method may
 * answer at once or with a promise.
 */
export type PersistentStorageType = {
    /** Returns the text of `key`, or `null` or `undefined` when it has none. */
    getItem: (
        key: string,
    ) => string | null | undefined | PromiseLike<string | null | undefined>;
    /** Keeps `text` under `key`. */
    setItem: (key: string, text: string) => unknown;
    /** Removes the text of `key`. */
    removeItem: (key: string) => unknown;
};

/** Says what `persistStore` was doing when an error came. */
export type PersistErrorContextType = {
    /**
     * `"load"` when the saved state could not be loaded or a listener of the
     * store threw on it, `"save"` when a change could not be saved or `clear`
     * could not remove the saved state.
     */
    step: "load" | "save";
    /** The saved text, when it was read but could not be used. */
    text?: string;
};

/** What to save, where, and how to read it back. */
export type PersistStoreArgumentsType<State extends object> = {
    /** The store to load and to save. */
    store: Pick<StoreType<State>, "getState" | "setState" | "subscribe">;
    /**
     * The storage, or a function that returns it. A browser that blocks
     * storage throws as soon as code reads `localStorage`, and with
     * `() => localStorage` that error goes to `onError`.
     */
    storage: PersistentStorageType | (() => PersistentStorageType);
    /** The key of the saved text. Each store needs its own. */
    key: string;
    /**
     * Gets every error of the storage, of the saved text and of the functions
     * below. The store keeps its state. A text that could not be used stays in
     * the storage until the next change of a saved field is saved over it; a
     * change that `onError` makes does not count.
     */
    onError: (error: unknown, context: PersistErrorContextType) => void;
    /**
     * The fields to save and to load. Leave out what must not be stored, such
     * as a token, or what is only of the moment, such as an open menu.
     *
     * @defaultValue every field
     */
    fields?: readonly (keyof State)[];
    /**
     * The version of the state's shape. Raise it when saved data of the old
     * shape no longer fits.
     *
     * @defaultValue 1
     */
    version?: number;
    /**
     * Turns the data of another version into the fields of this one. Without
     * it, or when it throws, that data is not loaded.
     */
    migrate?: (saved: { data: unknown; version: number }) => Partial<State>;
    /**
     * Returns the data when it is good and throws when it is not, such as the
     * `parse` of a schema. It gets the data as it was saved, which is only the
     * `fields` of that time, or what `migrate` returned. Without it, the data
     * is loaded as it is.
     */
    validate?: (data: unknown) => Partial<State>;
    /**
     * Writes the text to save. When it returns `undefined`, nothing is written
     * and `onError` gets an `Error`.
     *
     * @defaultValue `JSON.stringify`
     */
    stringify?: (value: unknown) => string | undefined;
    /**
     * Reads what `stringify` wrote.
     *
     * @defaultValue `JSON.parse`
     */
    parse?: (text: string) => unknown;
};

/** A running link between a store and its storage. */
export type StorePersistenceType = {
    /**
     * Resolves when the saved state was loaded, or could not be. It rejects
     * only when `onError` throws.
     */
    loaded: Promise<void>;
    /** Resolves when the load and every save so far have ended. */
    waitForSave: () => Promise<void>;
    /**
     * Removes the saved state, such as at sign-out. The store keeps its state,
     * so reset it first. The next change is saved again. When the removal
     * fails, the saved state stays in the storage, `onError` gets the error
     * with the step `"save"` and the promise still resolves.
     */
    clear: () => Promise<void>;
    /**
     * Ends the loading and the saving. A change that already waits for an
     * earlier save is still written. A change whose listeners still wait, inside
     * `batchUpdates` or a store listener, may not be saved.
     */
    stop: () => void;
};
