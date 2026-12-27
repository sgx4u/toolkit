import { describe, expect, it } from "vitest";
import type { JsonPatchOperationType } from "../types/json-patch.type.js";
import { applyJsonPatch } from "./apply-json-patch.js";

describe("applyJsonPatch", () => {
    const document = Object.freeze({
        a: 1,
        list: Object.freeze([1, 2, 3]),
    });

    it.each([
        [
            { op: "add", path: "/b", value: 2 },
            { a: 1, b: 2, list: [1, 2, 3] },
        ],
        [
            { op: "add", path: "/list/1", value: 9 },
            { a: 1, list: [1, 9, 2, 3] },
        ],
        [
            { op: "add", path: "/list/-", value: 9 },
            { a: 1, list: [1, 2, 3, 9] },
        ],
        [{ op: "add", path: "", value: 5 }, 5],
        [
            { op: "replace", path: "/list/0", value: 9 },
            { a: 1, list: [9, 2, 3] },
        ],
        [
            { op: "remove", path: "/list/1" },
            { a: 1, list: [1, 3] },
        ],
        [
            { op: "move", from: "/a", path: "/c" },
            { c: 1, list: [1, 2, 3] },
        ],
        [
            { op: "move", from: "/a", path: "/a" },
            { a: 1, list: [1, 2, 3] },
        ],
        [
            { op: "copy", from: "/a", path: "/list/0" },
            { a: 1, list: [1, 1, 2, 3] },
        ],
        [{ op: "test", path: "/list", value: [1, 2, 3] }, document],
    ] as const)("applies %j", (operation, expected) => {
        expect(applyJsonPatch({ document, patch: [operation] })).toEqual(
            expected,
        );
    });

    it.each([
        { op: "remove", path: "/x" },
        { op: "remove", path: "" },
        { op: "replace", path: "/x", value: 1 },
        { op: "add", path: "/x/y", value: 1 },
        { op: "add", path: "/list/4", value: 1 },
        { op: "add", path: "/list/x", value: 1 },
        { op: "add", path: "/a/b", value: 1 },
        { op: "add", path: "/__proto__", value: { p: 1 } },
        { op: "add", path: "/__proto__/p", value: 1 },
        { op: "test", path: "/a", value: 2 },
        { op: "copy", from: "/x", path: "/y" },
        { op: "move", from: "/list", path: "/list/0" },
        { op: "move", from: "bad", path: "/y" },
        { op: "add", path: "bad", value: 1 },
        { op: "nope", path: "/a" } as never,
    ] as const)("gives undefined for %j", (operation) => {
        expect(
            applyJsonPatch({ document, patch: [operation] }),
        ).toBeUndefined();
        expect(({} as { p?: number }).p).toBeUndefined();
    });

    it("applies none of the patch when one operation fails", () => {
        const input = { a: 1 };
        expect(
            applyJsonPatch({
                document: input,
                patch: [
                    { op: "replace", path: "/a", value: 2 },
                    { op: "remove", path: "/b" },
                ],
            }),
        ).toBeUndefined();
        expect(input).toEqual({ a: 1 });
    });
});

describe("applyJsonPatch with many operations", () => {
    it("never edits one place through another after copy and move", () => {
        const document = { a: { b: { n: 1 } } };
        expect(
            applyJsonPatch({
                document,
                patch: [
                    { op: "add", path: "/a/b/m", value: 2 },
                    { op: "copy", from: "/a", path: "/c" },
                    { op: "replace", path: "/c/b/n", value: 3 },
                    { op: "replace", path: "/a/b/m", value: 4 },
                    { op: "copy", from: "/a", path: "/a/d" },
                    { op: "move", from: "/c", path: "/e" },
                    { op: "add", path: "/e/b/k", value: 5 },
                ],
            }),
        ).toEqual({
            a: { b: { n: 1, m: 4 }, d: { b: { n: 1, m: 4 } } },
            e: { b: { n: 3, m: 2, k: 5 } },
        });
        expect(document).toEqual({ a: { b: { n: 1 } } });
    });

    it("gives what a full copy per operation gives, on random patches", () => {
        let seed = 1;
        const random = (limit: number): number => {
            seed = (seed * 48_271) % 2_147_483_647;
            return seed % limit;
        };

        for (let round = 0; round < 1500; round += 1) {
            const document = { a: [1, { b: 2 }], c: { d: [3], e: {} } };
            const input = structuredClone(document);
            const patch: JsonPatchOperationType[] = [];
            let expected: unknown = input;
            while (patch.length < 30) {
                const places = listPlaces(expected, "");
                const place = () => places[random(places.length)]!;
                const target = random(2) ? place() : `${place()}/k${random(3)}`;
                const operation = [
                    { op: "add", path: target, value: { v: [random(9)] } },
                    { op: "replace", path: place(), value: [random(9)] },
                    { op: "remove", path: place() },
                    { op: "copy", from: place(), path: target },
                    { op: "move", from: place(), path: target },
                ][random(5)] as JsonPatchOperationType;
                // A copy of its own for each step shares nothing by design.
                const next = applyJsonPatch({
                    document: structuredClone(expected),
                    patch: [structuredClone(operation)],
                });
                if (next === undefined) continue;

                patch.push(operation);
                expected = JSON.parse(JSON.stringify(next));
            }

            const original = structuredClone(patch);
            expect(applyJsonPatch({ document, patch })).toEqual(expected);
            expect(document).toEqual(input);
            expect(patch).toEqual(original);
        }
    });
});

/** Lists the pointer of every value in a document, the root included. */
function listPlaces(value: unknown, pointer: string): string[] {
    if (value === null || typeof value !== "object") return [pointer];

    return [
        pointer,
        ...Object.entries(value).flatMap(([key, item]) =>
            listPlaces(item, `${pointer}/${key}`),
        ),
    ];
}

it("does not move a value into itself, also when the next item takes its place", () => {
    const patch: JsonPatchOperationType[] = [
        { op: "move", from: "/0", path: "/0/x" },
    ];
    expect(
        applyJsonPatch({ document: [{ a: 1 }, { b: 2 }], patch }),
    ).toBeUndefined();
});

it("does not go on after an operation that removes the document", () => {
    const patch: JsonPatchOperationType[] = [
        { op: "remove", path: "" },
        { op: "add", path: "", value: 5 },
    ];
    expect(applyJsonPatch({ document: {}, patch })).toBeUndefined();
});

it("leaves no key behind for a removed or moved property", () => {
    const patch: JsonPatchOperationType[] = [
        { op: "remove", path: "/a" },
        { op: "move", from: "/b", path: "/c" },
    ];
    expect(applyJsonPatch({ document: { a: 1, b: 2 }, patch })).toStrictEqual({
        c: 2,
    });
});

it.each([
    [{ a: "text" }, "/a/b/c"],
    [{ a: null }, "/a/b"],
    [{}, "/a/b/c"],
])("adds nothing to %j when %s has no parent container", (document, path) => {
    expect(
        applyJsonPatch({ document, patch: [{ op: "add", path, value: 1 }] }),
    ).toBeUndefined();
});

it("keeps the key order when a value moves to its own place", () => {
    const moved = applyJsonPatch({
        document: { a: 1, b: 2 },
        patch: [{ op: "move", from: "/a", path: "/a" }],
    });
    expect(JSON.stringify(moved)).toBe('{"a":1,"b":2}');
});

it.each([
    [{ a: 1, b: [{ c: null }] }, { b: [{ c: null }], a: 1 }, true],
    [{ a: 1 }, { a: 2 }, false],
    [{ a: 1 }, { a: 1, b: 2 }, false],
    [{ a: 1, b: 2 }, { a: 1 }, false],
    [{ a: 1 }, { b: 1 }, false],
    [[1], { 0: 1 }, false],
    [{ 0: 1 }, [1], false],
    [{}, null, false],
])("tests %j against %j", (document, value, isEqual) => {
    const patch: JsonPatchOperationType[] = [{ op: "test", path: "", value }];
    expect(applyJsonPatch({ document, patch })).toBe(
        isEqual ? document : undefined,
    );
});

it("fails a test of values nested too deep to compare", () => {
    const nest = (levels: number) => {
        let value: unknown = 1;
        for (let level = 0; level < levels; level += 1) value = [value];
        return value;
    };
    const run = (levels: number) =>
        applyJsonPatch({
            document: nest(levels),
            patch: [{ op: "test", path: "", value: nest(levels) }],
        });

    expect(run(500)).toBeDefined();
    expect(run(20_000)).toBeUndefined();
});
