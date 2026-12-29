import { assertNumber, assertPositive } from "../utils/assert.util.js";
import { report } from "../utils/report.util.js";
import type {
    CreateStorageCacheArgumentsType,
    StorageCacheType,
    StorageLikeType,
} from "./create-storage-cache.type.js";

/** What is written under a key. `null` means it never expires. */
type EntryType<Value> = { value: Value; expiresAt: number | null };

/** A read or a write of one key that has not finished yet. */
type TaskType = { isWrite: boolean; isOvertaken: boolean };

/**
 * Returns a cache that keeps values as JSON, with an expiry, in `localStorage`
 * or any store with `getItem`, `setItem` and `removeItem`.
 *
 * Every method returns a promise, so a store that answers with promises works
 * the same way. A storage failure never rejects: a read gives `undefined`, a
 * write gives `false` and removes the old value of the key so it is not read
 * again, and `onError` is told. An entry that cannot be read is a miss, and an
 * expired one is removed when it is read. Neither removes a key that a later or
 * still running `set` of the same cache may have written. A value comes back as
 * `JSON.parse` gives it, so a `Date` returns as text; its shape is not checked
 * against `Value`, so change the `prefix` when the shape changes.
 *
 * @throws {@link RangeError} When `timeToLive` is not above 0. `set` rejects with one for a `NaN` `timeToLive`, and with a `TypeError` for a `BigInt` or a circular value, which JSON cannot write.
 * @example
 * const items = new Map<string, string>();
 * const drafts = createStorageCache<{ title: string }>({
 *     storage: {
 *         getItem: (key) => items.get(key) ?? null,
 *         setItem: (key, value) => items.set(key, value),
 *         removeItem: (key) => items.delete(key),
 *     },
 *     prefix: "draft:",
 * });
 * await drafts.set({ key: "7", value: { title: "Hi" } }) // true
 * await drafts.get("7") // { title: "Hi" }
 * @see {@link createCache} Keeps values in memory.
 */
export function createStorageCache<Value = unknown>({
    storage,
    prefix = "",
    timeToLive = Number.POSITIVE_INFINITY,
    onError,
    now = Date.now,
}: CreateStorageCacheArgumentsType): StorageCacheType<Value> {
    const functionName = "createStorageCache";
    assertPositive({ functionName, name: "timeToLive", value: timeToLive });
    const running = new Map<string, Set<TaskType>>();

    /**
     * Does a read or a write of a key, and tells it when a write overtook it. A
     * write overtakes what is already running, and a read starts overtaken
     * while a write runs.
     */
    async function track<Result>(
        key: string,
        isWrite: boolean,
        work: (task: TaskType) => Promise<Result>,
    ): Promise<Result> {
        const tasks = running.get(key) ?? new Set<TaskType>();
        const task = { isWrite, isOvertaken: false };
        for (const other of tasks) {
            if (isWrite) other.isOvertaken = true;
            else if (other.isWrite) task.isOvertaken = true;
        }

        running.set(key, tasks.add(task));
        try {
            return await work(task);
        } finally {
            tasks.delete(task);
            if (tasks.size === 0) running.delete(key);
        }
    }

    /** Returns the store, which may throw when it is blocked or missing. */
    function getStorage(): StorageLikeType {
        return typeof storage === "function" ? storage() : storage;
    }

    /** Removes a key, and reports a store that cannot. */
    async function remove(key: string): Promise<void> {
        try {
            await getStorage().removeItem(prefix + key);
        } catch (error) {
            report(onError, { operation: "remove", key, error });
        }
    }

    /**
     * Removes a key as a write of its own. It overtakes what still runs, which
     * would otherwise remove the key again, after a later `set`.
     */
    function discard(key: string): Promise<void> {
        return track(key, true, () => remove(key));
    }

    /**
     * Returns the entry of a key that can be read and still lasts, and removes
     * what has expired unless a write overtook it.
     */
    function read(key: string): Promise<EntryType<Value> | undefined> {
        return track(key, false, async (task) => {
            let text: string | null;
            try {
                text = await getStorage().getItem(prefix + key);
            } catch (error) {
                report(onError, { operation: "read", key, error });
                return undefined;
            }

            const entry = parseEntry<Value>(text);
            if (!entry) return undefined;
            if (entry.expiresAt === null || now() < entry.expiresAt) {
                return entry;
            }

            if (!task.isOvertaken) await remove(key);

            return undefined;
        });
    }

    /** Writes a text, and removes the old value when the store refuses it. */
    function write(key: string, text: string): Promise<boolean> {
        return track(key, true, async (task) => {
            try {
                await getStorage().setItem(prefix + key, text);
                return true;
            } catch (error) {
                report(onError, { operation: "write", key, error });
                // A later write owns the key, so its value must stay.
                if (!task.isOvertaken) await remove(key);
                return false;
            }
        });
    }

    return {
        get: async (key) => (await read(key))?.value,
        has: async (key) => (await read(key)) !== undefined,
        async set({ key, value, timeToLive: lifetime = timeToLive }) {
            assertNumber({
                functionName,
                name: "timeToLive",
                value: lifetime,
            });
            if (lifetime <= 0) {
                await discard(key);
                return false;
            }

            const expiresAt =
                lifetime === Number.POSITIVE_INFINITY ? null : now() + lifetime;

            return write(key, JSON.stringify({ value, expiresAt }));
        },
        delete: discard,
    };
}

/** Reads a stored text, or `undefined` when it is not an entry of the cache. */
function parseEntry<Value>(text: string | null): EntryType<Value> | undefined {
    if (text === null) return undefined;

    let parsed: Partial<EntryType<Value>> | null;
    try {
        parsed = JSON.parse(text) as typeof parsed;
    } catch {
        return undefined;
    }

    // Any JSON may be under the key, also `null`, a number or a list.
    const { value, expiresAt } = parsed ?? {};
    if (expiresAt !== null && typeof expiresAt !== "number") return undefined;

    // A stored `undefined` has no `value` field in the JSON.
    return { value: value as Value, expiresAt };
}
