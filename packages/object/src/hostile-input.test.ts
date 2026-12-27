import { describe, expect, it } from "vitest";
import * as objectPackage from "./index.js";

/**
 * The most one call may take. A call whose time grows with the square of the
 * size takes far longer than this, so the limit tells that apart from a
 * linear call on a slow machine that also measures coverage.
 */
const timeLimitMs = 2000;
const hostileLength = 100_000;

const hostileTexts = [
    "a".repeat(hostileLength),
    "a.".repeat(hostileLength / 2),
    "[".repeat(hostileLength),
    "a[4000000000]",
];

/** Data nested far past the depth limit. */
function buildDeep(): object {
    let value: object = {};
    for (let level = 0; level < 20_000; level += 1) value = { a: value };
    return value;
}

const deep = buildDeep();
const circular: Record<string, unknown> = { a: 1 };
circular["self"] = circular;

/** `count` users who all link to each other. */
function buildUsers(count: number): object {
    const users = Array.from({ length: count }, (_, index) => ({
        name: `user ${index}`,
        friends: [] as object[],
    }));
    for (const user of users) {
        user.friends = users.filter((friend) => friend !== user);
    }

    return users[0]!;
}

/** `count` users who each link to two later ones, so a walk goes deeper than the limit. */
function buildRing(count: number, note = 0): object {
    const users = Array.from({ length: count }, (_, id) => ({
        id,
        note,
        friends: [] as object[],
    }));
    users.forEach((user, index) => {
        user.friends = [1, 7].map((step) => users[(index + step) % count]!);
    });

    return { users };
}

const linked = [buildUsers(10), buildUsers(200), buildRing(1000)];

/** Modules in 10 layers, each one linked to all 8 of the next layer: 80 objects on 8 ** 10 paths. */
function buildLayers(): object {
    let modules: object[] = [];
    for (let layer = 0; layer < 10; layer += 1) {
        const links = modules;
        modules = Array.from({ length: 8 }, () => ({ layer, links }));
    }

    return { modules };
}

/**
 * The exports that go down every path, so shared objects cost them time at each one. `diffObjects`
 * does so only for objects that differ, and is given equal ones.
 */
const pathWalkers = new Set([
    "findPath",
    "findValue",
    "flattenObject",
    "mapValuesDeep",
    "walkObject",
]);

/** Every export that takes a path, with `text` as the path. */
const pathArguments: Record<string, (text: string) => unknown> = {
    applyPathUpdates: (text) => ({ object: {}, updates: { [text]: 1 } }),
    getPath: (text) => ({ object: {}, path: text }),
    hasPath: (text) => ({ object: {}, path: text }),
    maskValues: (text) => ({ object: { a: 1 }, paths: [text] }),
    omitPaths: (text) => ({ object: {}, paths: [text] }),
    parseObjectPath: (text) => text,
    pickPaths: (text) => ({ object: {}, paths: [text] }),
    setPath: (text) => ({ object: {}, path: text, value: 1 }),
    unflattenObject: (text) => ({ [text]: 1 }),
    unsetPath: (text) => ({ object: {}, path: text }),
    updatePath: (text) => ({ object: {}, path: text, update: () => 1 }),
};

/** Every export that walks nested data, with `data` as that data. */
const dataArguments: Record<string, (data: object) => unknown> = {
    cloneDeep: (data) => data,
    convertKeys: (data) => ({
        object: data,
        convert: (key: string) => key,
        deep: true,
    }),
    defaultsDeep: (data) => ({ object: data, defaults: data }),
    diffObjects: (data) => ({
        first: data,
        second: objectPackage.cloneDeep(data),
    }),
    findPath: (data) => ({ object: data, predicate: () => false }),
    findValue: (data) => ({ object: data, predicate: () => false }),
    flattenObject: (data) => data,
    freezeDeep: (data) => objectPackage.cloneDeep(data),
    hasCircularReference: (data) => data,
    isEqual: (data) => ({ first: data, second: objectPackage.cloneDeep(data) }),
    isMatch: (data) => ({
        object: data,
        source: objectPackage.cloneDeep(data),
    }),
    maskValues: (data) => ({ object: data, keys: ["a"] }),
    mapValuesDeep: (data) => ({ object: data, mapper: () => 1 }),
    matchesCondition: (data) => ({
        object: data,
        condition: objectPackage.cloneDeep(data),
    }),
    mergeDeep: (data) => ({ objects: [data, data] }),
    omitBy: (data) => ({ object: data, predicate: () => false, deep: true }),
    removeEmptyValues: (data) => ({ object: data, deep: true }),
    sanitizeObject: (data) => data,
    sortKeys: (data) => ({ object: data, deep: true }),
    walkObject: (data) => ({ object: data, visit: () => undefined }),
};

describe("hostile input", () => {
    it.each(Object.keys(pathArguments))(
        "%s finishes a 100,000 character path",
        (name) => {
            for (const text of hostileTexts) {
                expectQuickCall(name, pathArguments[name]!(text));
            }
        },
    );

    it.each(Object.keys(dataArguments))(
        "%s finishes deep and circular data",
        (name) => {
            expectQuickCall(name, dataArguments[name]!(deep));
            expectQuickCall(name, dataArguments[name]!(circular));
        },
    );

    it.each(Object.keys(dataArguments))(
        "%s finishes objects that all link to each other",
        (name) => {
            for (const users of linked) {
                expectQuickCall(name, dataArguments[name]!(users));
            }
        },
    );

    it("diffObjects finishes different objects in a long ring", () => {
        expectQuickCall("diffObjects", {
            first: buildRing(1000),
            second: buildRing(1000, 1),
        });
    });

    it("walkObject visits every user of a long ring once", () => {
        const visits = new Map<unknown, number>();
        objectPackage.walkObject({
            object: buildRing(1000),
            visit: (value, path) => {
                if (path.at(-1) !== "id") return;
                visits.set(value, (visits.get(value) ?? 0) + 1);
            },
        });

        expect(visits.size).toBe(1000);
        expect(new Set(visits.values())).toEqual(new Set([1]));
    });

    it.each(
        Object.keys(dataArguments).filter((name) => !pathWalkers.has(name)),
    )("%s finishes objects shared at many levels", (name) => {
        expectQuickCall(name, dataArguments[name]!(buildLayers()));
    });
});

const size = 20_000;
const keys = Array.from({ length: size }, (_, index) => `k${index}`);
const full = Object.fromEntries(keys.map((key) => [key, 1]));
const changed = Object.fromEntries(keys.map((key) => [key, 2]));
const list = Array.from({ length: size * 10 }, (_, index) => index);
const patch = objectPackage.diffObjects({
    first: { nested: full },
    second: { nested: changed },
});

/** One call of each export that applies several changes, with very many of them. */
const manyChanges: Record<string, unknown> = {
    applyObjectPatch: { object: { nested: full }, patch },
    applyPathUpdates: {
        object: { nested: full },
        updates: Object.fromEntries(keys.map((key) => [`nested.${key}`, 2])),
    },
    diffObjects: { first: list, second: [] },
    maskValues: {
        object: { nested: Object.fromEntries(keys.map((key) => [key, {}])) },
        paths: keys.map((key) => `nested.${key}.token`),
    },
    // Fewer objects than keys, because one merge does more work than one write. Copying the result
    // for each object would still take several times the limit.
    mergeDeep: {
        objects: keys
            .slice(0, 5000)
            .map((key) => ({ nested: { [key]: [1] }, list: [1] })),
        arrays: "concat",
    },
    omitPaths: {
        object: { list, nested: full },
        paths: keys.flatMap((key, index) => [
            `nested.${key}`,
            `list[${index * 2}]`,
        ]),
    },
    pickPaths: { object: full, paths: keys },
    revertObjectPatch: { object: { nested: changed }, patch },
    unflattenObject: full,
};

describe("many changes", () => {
    it.each(Object.keys(manyChanges))("%s takes linear time", (name) => {
        expectQuickCall(name, manyChanges[name]);
    });

    it("does not copy a long array for writes it skips", () => {
        expectQuickCall("applyPathUpdates", {
            object: { list },
            updates: Object.fromEntries(
                keys.map((_, index) => [`list[${100_001 + index}]`, 1]),
            ),
        });
    });
});

/** A chain of 600 objects, each one under the key `a` of the one before. */
function buildChain(end: object): object {
    let chain = end;
    for (let level = 1; level < 600; level += 1) chain = { a: chain };
    return chain;
}

/** Returns the object `level` steps down a chain. */
function readLevel(chain: unknown, level: number): unknown {
    let value = chain;
    for (let step = 0; step < level; step += 1) {
        value = (value as { a: unknown }).a;
    }

    return value;
}

describe("the depth limit of 500 levels", () => {
    const chain = buildChain({ b: 1 });

    it.each<[string, (object: object) => unknown]>([
        ["cloneDeep", objectPackage.cloneDeep],
        [
            "mergeDeep",
            (object) => objectPackage.mergeDeep({ objects: [object] }),
        ],
        [
            "omitBy",
            (object) =>
                objectPackage.omitBy({
                    object,
                    predicate: () => false,
                    deep: true,
                }),
        ],
        [
            "removeEmptyValues",
            (object) => objectPackage.removeEmptyValues({ object, deep: true }),
        ],
        [
            "mapValuesDeep",
            (object) =>
                objectPackage.mapValuesDeep({ object, mapper: () => 1 }),
        ],
        [
            "convertKeys",
            (object) =>
                objectPackage.convertKeys({
                    object,
                    convert: (key) => key,
                    deep: true,
                }),
        ],
        [
            "sortKeys",
            (object) => objectPackage.sortKeys({ object, deep: true }),
        ],
        [
            "evolve",
            (object) =>
                objectPackage.evolve({
                    object,
                    rules: buildChain({}) as Record<string, never>,
                }),
        ],
    ])("%s keeps what is below it by reference", (_name, copy) => {
        const result = copy(chain);

        expect(readLevel(result, 499)).not.toBe(readLevel(chain, 499));
        expect(readLevel(result, 500)).toBe(readLevel(chain, 500));
    });

    it("sanitizeObject leaves out what is below it", () => {
        const result = objectPackage.sanitizeObject(chain);

        expect(readLevel(result, 499)).toStrictEqual({ a: undefined });
    });

    it("walkObject and flattenObject stop at it", () => {
        let count = 0;
        objectPackage.walkObject({ object: chain, visit: () => (count += 1) });

        expect(count).toBe(500);
        expect(Object.values(objectPackage.flattenObject(chain))).toEqual([
            readLevel(chain, 500),
        ]);
    });

    it("diffObjects, hasCircularReference and maskValues reach the last level", () => {
        // The values of the object at level 499 are 500 levels down.
        const last = readLevel(chain, 100) as object;
        const other = objectPackage.cloneDeep(last);
        (readLevel(other, 499) as { b: number }).b = 2;
        const end: { self?: unknown } = {};
        end.self = end;
        const masked = objectPackage.maskValues({ object: last });

        expect(
            objectPackage.diffObjects({ first: last, second: other }),
        ).toHaveLength(1);
        expect(
            objectPackage.diffObjects({
                first: { a: last },
                second: { a: other },
            }),
        ).toEqual([]);
        expect(
            objectPackage.hasCircularReference(readLevel(buildChain(end), 100)),
        ).toBe(true);
        expect(
            objectPackage.hasCircularReference(readLevel(buildChain(end), 99)),
        ).toBe(false);
        expect(masked).toEqual(last);
        expect(
            readLevel(objectPackage.maskValues({ object: { a: last } }), 500),
        ).toBe("***");
    });

    it("diffObjects and hasCircularReference do not look below it", () => {
        const end: { self?: unknown } = {};
        end.self = end;

        expect(
            objectPackage.diffObjects({
                first: chain,
                second: buildChain({ b: 2 }),
            }),
        ).toEqual([]);
        expect(objectPackage.hasCircularReference(buildChain(end))).toBe(false);
    });
});

/** Records in a list that are also linked in one long chain, as the messages of a chat can be. */
function buildLinkedList(): { next: object | null; note: object }[] {
    const records = Array.from({ length: 1200 }, () => ({
        next: null as object | null,
        note: { b: { text: "x", secret: "y" } },
    }));
    records.forEach((record, index) => {
        record.next = records[index + 1] ?? null;
    });

    return records;
}

describe("a list whose records link to each other past 500 levels", () => {
    const list = buildLinkedList();
    const isDropped = (_value: unknown, key: string): boolean =>
        key === "secret";

    it.each<[string, () => unknown, object]>([
        [
            "cloneDeep",
            () => objectPackage.cloneDeep(list),
            { b: { text: "x", secret: "y" } },
        ],
        [
            "convertKeys",
            () =>
                objectPackage.convertKeys({
                    object: list,
                    convert: (key) => (key === "text" ? "TEXT" : key),
                    deep: true,
                }),
            { b: { TEXT: "x", secret: "y" } },
        ],
        [
            "maskValues",
            () => objectPackage.maskValues({ object: list, keys: ["secret"] }),
            { b: { text: "x", secret: "***" } },
        ],
        [
            "omitBy",
            () =>
                objectPackage.omitBy({
                    object: list,
                    predicate: isDropped,
                    deep: true,
                }),
            { b: { text: "x" } },
        ],
        [
            "sanitizeObject",
            () => objectPackage.sanitizeObject(list),
            { b: { text: "x", secret: "y" } },
        ],
    ])("%s copies every record in full", (_name, copy, note) => {
        const records = copy() as typeof list;

        expect(records).toHaveLength(list.length);
        records.forEach((record, index) => {
            expect(record.note).toEqual(note);
            expect((record.note as { b: object }).b).not.toBe(
                (list[index]!.note as { b: object }).b,
            );
            expect(record.next).toBe(records[index + 1] ?? null);
        });
    });

    it("findValue, findPath, walkObject and flattenObject reach every record", () => {
        const records = buildLinkedList();
        records.forEach((record, index) => {
            record.note = { b: { id: `n${index}` } };
        });
        const ids = records.map((_, index) => `n${index}`);
        const visited: unknown[] = [];
        objectPackage.walkObject({
            object: records,
            visit: (value, path) => {
                if (path.at(-1) === "id") visited.push(value);
            },
        });
        const flat = objectPackage.flattenObject(records);

        expect(visited).toEqual(ids);
        for (const index of [0, 498, 499, 1199]) {
            const predicate = (value: unknown): boolean => value === ids[index];
            const path = `[${index}].note.b.id`;

            expect(
                objectPackage.findValue({ object: records, predicate }),
            ).toBe(ids[index]);
            expect(objectPackage.findPath({ object: records, predicate })).toBe(
                path,
            );
            expect(flat[path]).toBe(ids[index]);
        }
    });

    it("walkObject stays within 500 levels where a loop meets a long chain", () => {
        const end = { b: 1 };
        // The end is 1 level down, and 600 through the chain that also leads back to the start.
        const start: Record<string, unknown> = { end };
        start["chain"] = { start, a: buildChain(end) };
        // The chain ends 500 levels down, and 501 by the way through the loop.
        const chain = readLevel(buildChain(end), 102);
        const loop: Record<string, unknown> = { chain };
        loop["self"] = loop;

        for (const object of [start, { a: { chain, loop } }]) {
            let longest = 0;
            let count = 0;
            objectPackage.walkObject({
                object,
                visit: (_value, path) => {
                    longest = Math.max(longest, path.length);
                    if (path.at(-1) === "b") count += 1;
                },
            });

            expect(longest).toBeLessThanOrEqual(500);
            expect(count).toBe(1);
        }
    });

    it("mapValuesDeep maps every record", () => {
        const records = objectPackage.mapValuesDeep<typeof list>({
            object: list,
            mapper: (value) => (value === "x" ? "mapped" : value),
        });

        records.forEach((record, index) => {
            expect(record.note).toEqual({ b: { text: "mapped", secret: "y" } });
            expect(record.next).toBe(records[index + 1] ?? null);
        });
    });

    it("removeEmptyValues cleans every record", () => {
        const records = buildLinkedList();
        for (const record of records) record.note = { b: { x: "", y: 1 } };
        const cleaned = objectPackage.removeEmptyValues({
            object: records,
            deep: true,
        });

        for (const { note } of cleaned as typeof list) {
            expect(note).toEqual({ b: { y: 1 } });
        }
    });

    it("mergeDeep merges every record", () => {
        const added = buildLinkedList();
        for (const record of added) record.note = { b: { more: 1 } };
        const merged = objectPackage.mergeDeep<{ list: typeof list }>({
            objects: [{ list }, { list: added }],
            arrays: "mergeByIndex",
        });

        for (const { note } of merged.list) {
            expect(note).toEqual({ b: { text: "x", secret: "y", more: 1 } });
        }
    });

    it("diffObjects lists a change in any record, at the shortest path", () => {
        for (const index of [0, 498, 499, 1199]) {
            const changed = objectPackage.cloneDeep(list);
            changed[index]!.note = { b: { text: "x", secret: "z" } };
            const patch = objectPackage.diffObjects({
                first: list,
                second: changed,
            });

            expect(patch.map(({ path }) => path)).toEqual([
                [index, "note", "b", "secret"],
            ]);
        }
    });

    it("hasCircularReference finds a loop behind a long and a short way", () => {
        const loop: Record<string, unknown> = {};
        loop["inner"] = { loop };
        let long: object = loop;
        for (let level = 0; level < 498; level += 1) long = { long };

        expect(objectPackage.hasCircularReference({ long, loop })).toBe(true);
        expect(objectPackage.hasCircularReference({ loop, long })).toBe(true);
        expect(objectPackage.hasCircularReference(list)).toBe(false);
    });

    it("sortKeys sorts every record", () => {
        const records = objectPackage.sortKeys({ object: list, deep: true });

        for (const { note } of records as unknown as {
            note: { b: object };
        }[]) {
            expect(Object.keys(note.b)).toEqual(["secret", "text"]);
        }
    });
});

/** Calls an export and checks that it returns in time. */
function expectQuickCall(name: string, argument: unknown): void {
    const call = (
        objectPackage as unknown as Record<
            string,
            (argument: unknown) => unknown
        >
    )[name]!;
    const started = performance.now();

    expect(() => call(argument)).not.toThrow();
    expect(performance.now() - started).toBeLessThan(timeLimitMs);
}
