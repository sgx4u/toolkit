import { describe, expect, it } from "vitest";
import * as cachePackage from "./topics/cache.topic.js";

/**
 * The input sweep: every export is called with one ordinary argument and with
 * the awkward numbers its types allow. A call may only return, or say with a
 * `RangeError` of the package which number it cannot use. Every argument is
 * frozen, so a mutation fails too, and what each function returns is used once.
 *
 * A new export needs one entry in `ordinaryArguments` and in `uses`; the first
 * test fails until it has them.
 */

const items = new Map<string, string>();

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, Record<string, unknown>> = {
    createCache: {
        maximumSize: 2,
        maximumWeight: 10,
        getWeight: () => 1,
        timeToLive: 100,
    },
    createExpiringValue: {
        load: () => 1,
        timeToLive: 100,
        renewBefore: 10,
    },
    createStaleWhileRevalidateCache: {
        load: (input: number) => input,
        timeToLive: 100,
        maximumStaleTime: 100,
        maximumSize: 2,
    },
    createStorageCache: {
        storage: {
            getItem: (key: string) => items.get(key) ?? null,
            setItem: (key: string, value: string) => items.set(key, value),
            removeItem: (key: string) => items.delete(key),
        },
        timeToLive: 100,
    },
    memoizeAsync: {
        run: (input: number) => input,
        maximumSize: 2,
        timeToLive: 100,
    },
    shareInFlight: { run: (input: number) => input },
};

/** Uses what each export returned. */
const uses: Record<string, (created: never) => unknown> = {
    createCache: (cache: ReturnType<typeof cachePackage.createCache>) => {
        cache.set({ key: "a", value: 1 });
        return cache.get("a");
    },
    createExpiringValue: (
        value: ReturnType<typeof cachePackage.createExpiringValue>,
    ) => value.get(),
    createStaleWhileRevalidateCache: (cache: {
        get: (input: number) => unknown;
    }) => cache.get(1),
    createStorageCache: async (
        cache: ReturnType<typeof cachePackage.createStorageCache>,
    ) => {
        await cache.set({ key: "a", value: 1 });
        return cache.get("a");
    },
    memoizeAsync: (load: (input: number) => unknown) => load(1),
    shareInFlight: (load: (input: number) => unknown) => load(1),
};

const awkwardNumbers = [
    0,
    -1,
    1.5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.MAX_SAFE_INTEGER,
];

const functionNames = Object.entries(cachePackage)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("input sweep", () => {
    it("has an argument and a use for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
        expect(Object.keys(uses).sort()).toEqual(functionNames);
    });

    it.each(functionNames)(
        "%s returns for ordinary and awkward input",
        async (name) => {
            const create = (
                cachePackage as unknown as Record<
                    string,
                    (argument: unknown) => unknown
                >
            )[name]!;

            for (const argument of listArguments(ordinaryArguments[name]!)) {
                try {
                    await uses[name]!(create(argument) as never);
                } catch (error) {
                    expect(error).toBeInstanceOf(RangeError);
                    expect((error as Error).message).toMatch(
                        new RegExp(`^${name}: \\w+ must be `),
                    );
                }
            }
        },
    );
});

/** Lists the ordinary argument and its awkward forms, all frozen. */
function listArguments(ordinary: Record<string, unknown>): unknown[] {
    const variants = [ordinary];
    for (const [field, value] of Object.entries(ordinary)) {
        if (typeof value !== "number") continue;
        for (const awkward of awkwardNumbers) {
            variants.push({ ...ordinary, [field]: awkward });
        }
    }

    return variants.map((variant) => Object.freeze(variant));
}
