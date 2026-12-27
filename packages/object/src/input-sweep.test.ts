import { describe, expect, it } from "vitest";
import * as objectPackage from "./index.js";

/**
 * The input sweep: every export is called with one ordinary argument and
 * with the awkward values its types allow. A call may only return. Any
 * throw fails, and every argument is frozen so a mutation fails too.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

const object = { a: 1, b: { c: [1, 2] } };
const predicate = (): boolean => true;
const mapper = (value: unknown, key: string): string => key;
const patch = [{ path: ["a"], kind: "changed", before: 1, after: 2 }];

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, unknown> = {
    applyObjectPatch: { object, patch },
    applyPathUpdates: { object, updates: { "b.d": 1 } },
    cloneDeep: object,
    convertKeys: { object, convert: (key: string) => key, deep: true },
    defaults: { object, defaults: { d: 1 } },
    defaultsDeep: { object, defaults: { d: 1 } },
    diffObjects: { first: object, second: {} },
    evolve: { object, rules: {} },
    findKey: { object, predicate },
    findPath: { object, predicate },
    findValue: { object, predicate },
    flattenObject: object,
    formatObjectPath: ["a", 0],
    freezeDeep: object,
    getPath: { object, path: "b.c[0]" },
    hasCircularReference: object,
    hasPath: { object, path: "b.c[0]" },
    invert: { a: "x" },
    invertBy: { object },
    isEmptyObject: object,
    isEqual: { first: object, second: object },
    isMatch: { object, source: { a: 1 } },
    isPlainObject: object,
    isShallowEqual: { first: object, second: object },
    mapEntries: { object, mapper: () => undefined },
    mapKeys: { object, mapper },
    mapValues: { object, mapper },
    mapValuesDeep: { object, mapper },
    matchesCondition: { object, condition: { a: 1, $or: [{ a: 2 }] } },
    maskValues: { object, keys: ["a"], paths: ["b.c"] },
    mergeDeep: { objects: [object, object], arrays: "concat" },
    omit: { object, keys: ["a"] },
    omitBy: { object, predicate },
    omitPaths: { object, paths: ["b.c[0]"] },
    parseObjectPath: "a.b[0]",
    pick: { object, keys: ["a"] },
    pickBy: { object, predicate },
    pickPaths: { object, paths: ["b.c[0]"] },
    removeEmptyValues: { object, deep: true },
    renameKeys: { object, keys: { a: "z" } },
    revertObjectPatch: { object, patch },
    sanitizeObject: object,
    setPath: { object, path: "b.c[0]", value: 2 },
    sortKeys: { object, deep: true },
    splitObject: { object, keys: ["a"] },
    unflattenObject: { "a.b": 1 },
    unsetPath: { object, path: "b.c[0]" },
    updatePath: { object, path: "a", update: () => 2 },
    walkObject: { object, visit: () => undefined },
    zipObject: { keys: ["a"], values: [1] },
};

const awkwardTexts = [
    "",
    " ",
    "__proto__",
    "constructor.prototype.x",
    "a[4000000000]",
    "[[[..",
    "\uD800",
    "x".repeat(10_000),
];

const functionNames = Object.entries(objectPackage)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("input sweep", () => {
    it("has an ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)("%s returns", (name) => {
        const call = (
            objectPackage as unknown as Record<
                string,
                (argument: unknown) => unknown
            >
        )[name]!;

        for (const argument of listArguments(ordinaryArguments[name])) {
            expect(() => call(freezeDeep(argument))).not.toThrow();
        }
    });
});

/** Lists the ordinary argument and its awkward forms. */
function listArguments(ordinary: unknown): unknown[] {
    if (typeof ordinary === "string") return [ordinary, ...awkwardTexts];
    if (Array.isArray(ordinary)) return [ordinary, [], [""], [Number.NaN]];

    const variants: unknown[] = [ordinary];
    for (const [field, value] of Object.entries(ordinary as object)) {
        if (field === "path") {
            variants.push(
                ...awkwardTexts.map((path) => ({
                    ...(ordinary as object),
                    path,
                })),
            );
        } else if (Array.isArray(value)) {
            variants.push({ ...(ordinary as object), [field]: [] });
        } else if (typeof value === "object") {
            variants.push(
                { ...(ordinary as object), [field]: {} },
                { ...(ordinary as object), [field]: [] },
                { ...(ordinary as object), [field]: new Date(0) },
            );
        }
    }

    return variants;
}

/** Freezes `value` and every nested object and array. */
function freezeDeep(value: unknown): unknown {
    if (value === null || typeof value !== "object") return value;
    if (Object.isFrozen(value)) return value;
    for (const nested of Object.values(value)) freezeDeep(nested);
    return Object.freeze(value);
}
