import { describe, expect, it } from "vitest";
import { applyJsonPatch } from "../apply-json-patch/apply-json-patch.js";
import { toJsonValue } from "../to-json-value/to-json-value.js";
import { createJsonPatch } from "./create-json-patch.js";

describe("createJsonPatch", () => {
    it("lists replaced and removed keys", () => {
        expect(
            createJsonPatch({ before: { a: 1, b: 2 }, after: { a: 3 } }),
        ).toEqual([
            { op: "replace", path: "/a", value: 3 },
            { op: "remove", path: "/b" },
        ]);
        expect(createJsonPatch({ before: [1, 3], after: [1, 2, 3] })).toEqual([
            { op: "add", path: "/1", value: 2 },
        ]);
    });

    it.each([
        [{ a: 1 }, { a: 1 }],
        [
            [1, 2, 3, 4],
            [1, 4],
        ],
        [
            [1, 2],
            [3, 4, 5],
        ],
        [[{ a: [1] }], [{ a: [2], b: 1 }, 0]],
        [{ "a/b": { "~": 1 } }, { "a/b": { "~": 2 }, c: null }],
        [[], { a: 1 }],
        [1, "1"],
        [null, [null]],
    ])("turns %j into %j", (before, after) => {
        const patch = createJsonPatch({ before, after });
        expect(applyJsonPatch({ document: before, patch })).toEqual(after);
    });

    it("ends on a value that holds itself more than once", () => {
        const make = (n: number) => {
            const root: Record<string, unknown> = { n };
            root["a"] = { up: root, n };
            root["b"] = { up: root, n };
            return root;
        };
        const after = make(2);

        expect(createJsonPatch({ before: make(1), after })).toEqual([
            { op: "replace", path: "", value: after },
        ]);
    }, 2000);
});

it("sees a change late in a large value that toJsonValue copied whole", () => {
    const rows = Array.from({ length: 2500 }, (_, n) => ({
        n,
        a: 1,
        b: 2,
        c: 3,
    }));
    const changed = rows.map((row) =>
        row.n === 2400 ? { ...row, n: -1 } : row,
    );
    const [before, after] = [rows, changed].map((value) =>
        toJsonValue({ value, maximumItems: Number.POSITIVE_INFINITY }),
    );
    expect(createJsonPatch({ before, after })).toEqual([
        { op: "replace", path: "/2400/n", value: -1 },
    ]);
});

it("replaces a value by one of another kind", () => {
    for (const [before, after] of [
        [{}, []],
        [[], {}],
        [{}, null],
        ["x", {}],
    ]) {
        expect(createJsonPatch({ before, after })).toEqual([
            { op: "replace", path: "", value: after },
        ]);
    }
});

it("walks an object that appears twice, which holds no cycle", () => {
    const shared = { n: 1 };
    expect(
        createJsonPatch({
            before: { list: [] },
            after: { list: [shared, shared] },
        }),
    ).toEqual([
        { op: "add", path: "/list/0", value: { n: 1 } },
        { op: "add", path: "/list/1", value: { n: 1 } },
    ]);
});

it("treats an undefined property as missing", () => {
    expect(createJsonPatch({ before: {}, after: { a: undefined } })).toEqual(
        [],
    );
});

it("adds an item that equals the last one at the end", () => {
    expect(createJsonPatch({ before: [1], after: [1, 1] })).toEqual([
        { op: "add", path: "/1", value: 1 },
    ]);
});

it("replaces a change that is nested deeper than 500 levels", () => {
    const nest = (value: unknown) => {
        let result = value;
        for (let level = 0; level < 20_000; level += 1) result = [result];
        return result;
    };
    const patch = createJsonPatch({ before: nest(1), after: nest(2) });

    expect(patch).toHaveLength(1);
    expect(patch[0]?.path).toBe("/0".repeat(500));
});

it("ends on a value whose parts are shared many times", () => {
    let after: unknown = { a: 1 };
    for (let level = 0; level < 100; level += 1) after = [after, after];

    const patch = createJsonPatch({ before: {}, after });
    expect(patch).toHaveLength(1);
    expect(patch[0]?.op === "replace" && patch[0].value === after).toBe(true);
}, 2000);
