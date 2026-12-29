import type {
    CacheType,
    CreateCacheArgumentsType,
    EvictionReasonType,
    EvictionType,
} from "../create-cache/create-cache.type.js";
import { assertCount, assertNumber, assertPositive } from "./assert.util.js";
import { getRoundingSlack } from "./usage.util.js";

/** One entry, linked to the entries used before and after it. */
type NodeType<Key, Value> = {
    key: Key;
    value: Value;
    expiresAt: number;
    weight: number;
    previous: NodeType<Key, Value>;
    next: NodeType<Key, Value>;
};

/**
 * The store behind every cache of this package: a map for lookup and a linked
 * list in the order of use, so each call costs the same at any size.
 * `functionName` is the export named in a `RangeError`.
 */
export function createStore<Key, Value>(
    functionName: string,
    {
        maximumSize = Number.POSITIVE_INFINITY,
        maximumWeight,
        getWeight,
        timeToLive = Number.POSITIVE_INFINITY,
        onEvict,
        now = Date.now,
    }: CreateCacheArgumentsType<Key, Value>,
): CacheType<Key, Value> {
    assertCount({ functionName, name: "maximumSize", value: maximumSize });
    assertPositive({ functionName, name: "timeToLive", value: timeToLive });
    const weightLimit = maximumWeight ?? Number.POSITIVE_INFINITY;
    assertPositive({ functionName, name: "maximumWeight", value: weightLimit });
    // Without weights the limit would hold nothing back, so it is refused.
    if (maximumWeight !== undefined && !getWeight) {
        throw new RangeError(
            `${functionName}: getWeight must be given with maximumWeight, received undefined`,
        );
    }

    // Fractions such as 0.1 and 0.2 add up to just above their sum.
    const totalLimit = weightLimit + getRoundingSlack(weightLimit);

    const nodes = new Map<Key, NodeType<Key, Value>>();
    // The ends of the list: `next` is the entry used longest ago.
    const ends = {} as NodeType<Key, Value>;
    ends.previous = ends;
    ends.next = ends;
    let totalWeight = 0;

    /** Puts an entry at the recently used end. */
    function link(node: NodeType<Key, Value>): void {
        node.previous = ends.previous;
        node.next = ends;
        ends.previous.next = node;
        ends.previous = node;
    }

    /** Takes an entry out of the list. */
    function unlink(node: NodeType<Key, Value>): void {
        node.previous.next = node.next;
        node.next.previous = node.previous;
    }

    /** Takes an entry out of the store. */
    function remove(node: NodeType<Key, Value>): void {
        unlink(node);
        nodes.delete(node.key);
        // Starting again at 0 keeps fraction weights from drifting.
        totalWeight = nodes.size === 0 ? 0 : totalWeight - node.weight;
    }

    /**
     * Tells the caller which values left. Every one is told even when `onEvict`
     * throws; the first error is thrown after that.
     */
    function notify(evictions: EvictionType<Key, Value>[]): void {
        if (!onEvict) return;

        let failure: { error: unknown } | undefined;
        for (const eviction of evictions) {
            try {
                const result: unknown = onEvict(eviction);
                // Nobody waits for an async `onEvict`, so its rejection stops here.
                Promise.resolve(result).catch(() => {
                    // The eviction has happened and must stay harmless.
                });
            } catch (error) {
                failure ??= { error };
            }
        }

        if (failure !== undefined) throw failure.error;
    }

    /** Removes an entry and tells the caller. */
    function evict(
        node: NodeType<Key, Value>,
        reason: EvictionReasonType,
    ): void {
        remove(node);
        notify([{ key: node.key, value: node.value, reason }]);
    }

    /** Returns the entry of a key, and removes it first when it has expired. */
    function find(key: Key): NodeType<Key, Value> | undefined {
        const node = nodes.get(key);
        if (!node || now() < node.expiresAt) return node;

        evict(node, "expired");

        return undefined;
    }

    /** The weight of a value, 0 when weights are not counted. */
    function weigh(key: Key, value: Value): number {
        if (maximumWeight === undefined || !getWeight) return 0;

        const weight = getWeight({ key, value });
        // An endless weight would leave the total unusable.
        if (weight >= 0 && Number.isFinite(weight)) return weight;
        throw new RangeError(
            `${functionName}: weight must be a finite number of 0 or more, received ${weight}`,
        );
    }

    /** Removes what has expired or does not fit, after a new entry. */
    function makeRoom(time: number): EvictionType<Key, Value>[] {
        const evictions: EvictionType<Key, Value>[] = [];
        // Expired entries at the old end go on every write, so keys that are
        // never read again do not pile up.
        while (ends.next !== ends) {
            const { key, value, expiresAt } = ends.next;
            const isExpired = time >= expiresAt;
            // The new entry fits on its own, so it is never the one to go.
            const isOver =
                nodes.size > 1 &&
                (nodes.size > maximumSize || totalWeight > totalLimit);
            if (!isExpired && !isOver) break;

            remove(ends.next);
            const reason = isExpired ? "expired" : "size";
            evictions.push({ key, value, reason });
        }

        return evictions;
    }

    return {
        get(key) {
            const node = find(key);
            if (!node) return undefined;

            unlink(node);
            link(node);

            return node.value;
        },
        has: (key) => find(key) !== undefined,
        set({ key, value, timeToLive: lifetime = timeToLive }) {
            assertNumber({
                functionName,
                name: "timeToLive",
                value: lifetime,
            });
            const weight = weigh(key, value);
            const time = now();
            const evictions: EvictionType<Key, Value>[] = [];

            const old = nodes.get(key);
            if (old) {
                remove(old);
                const isExpired = time >= old.expiresAt;
                // The same value set again has not left the cache.
                if (isExpired || !Object.is(old.value, value)) {
                    evictions.push({
                        key,
                        value: old.value,
                        reason: isExpired ? "expired" : "replaced",
                    });
                }
            }

            if (lifetime <= 0) {
                evictions.push({ key, value, reason: "expired" });
            } else if (weight > weightLimit) {
                evictions.push({ key, value, reason: "size" });
            } else {
                const node = {
                    key,
                    value,
                    weight,
                    expiresAt: time + lifetime,
                } as NodeType<Key, Value>;
                nodes.set(key, node);
                link(node);
                totalWeight += weight;
                for (const eviction of makeRoom(time)) evictions.push(eviction);
            }

            notify(evictions);
        },
        delete(key) {
            const node = find(key);
            if (!node) return false;

            evict(node, "deleted");

            return true;
        },
        clear() {
            const evictions: EvictionType<Key, Value>[] = [];
            const time = now();
            for (const { key, value, expiresAt } of nodes.values()) {
                const reason = time >= expiresAt ? "expired" : "deleted";
                evictions.push({ key, value, reason });
            }

            nodes.clear();
            ends.previous = ends;
            ends.next = ends;
            totalWeight = 0;

            notify(evictions);
        },
        purgeExpired() {
            const evictions: EvictionType<Key, Value>[] = [];
            const time = now();
            for (const node of nodes.values()) {
                if (time < node.expiresAt) continue;
                remove(node);
                evictions.push({
                    key: node.key,
                    value: node.value,
                    reason: "expired",
                });
            }

            notify(evictions);

            return evictions.length;
        },
        entries() {
            const entries: [key: Key, value: Value][] = [];
            const time = now();
            for (let node = ends.next; node !== ends; node = node.next) {
                if (time < node.expiresAt) entries.push([node.key, node.value]);
            }

            return entries;
        },
        get size() {
            return nodes.size;
        },
    };
}
