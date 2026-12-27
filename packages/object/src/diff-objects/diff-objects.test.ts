import { describe, expect, it } from "vitest";
import { diffObjects } from "./diff-objects.js";

describe("diffObjects", () => {
    it("lists changed, removed and added keys", () => {
        const first = Object.freeze({ a: 1, b: 2, list: [1, 2, 3] });

        expect(
            diffObjects({ first, second: { a: 3, list: [1], c: 4 } }),
        ).toEqual([
            { path: ["a"], kind: "changed", before: 1, after: 3 },
            { path: ["list", 2], kind: "removed", before: 3 },
            { path: ["list", 1], kind: "removed", before: 2 },
            { path: ["b"], kind: "removed", before: 2 },
            { path: ["c"], kind: "added", after: 4 },
        ]);
    });

    it("gives no changes for equal values", () => {
        expect(
            diffObjects({
                first: { d: new Date(0) },
                second: { d: new Date(0) },
            }),
        ).toEqual([]);
    });

    it("describes a different root as one change", () => {
        expect(diffObjects({ first: 1, second: [] })).toEqual([
            { path: [], kind: "changed", before: 1, after: [] },
        ]);
    });

    it.each([
        [[1], { 0: 1 }],
        [{ 0: 1 }, [1]],
        [{}, new Date(0)],
        [new Date(0), {}],
    ])("describes %o and %o, of two kinds, as one change", (before, after) => {
        expect(diffObjects({ first: before, second: after })).toEqual([
            { path: [], kind: "changed", before, after },
        ]);
    });

    it("lists removed keys in key order", () => {
        expect(
            diffObjects({ first: { a: 1, b: 2 }, second: {} }).map(
                (change) => change.path,
            ),
        ).toEqual([["a"], ["b"]]);
    });

    it("stops at a cycle", () => {
        const first: Record<string, unknown> = {};
        first["self"] = first;
        const second: Record<string, unknown> = {};
        second["self"] = second;

        expect(diffObjects({ first, second })).toEqual([]);
    });

    it("lists a very long removal", () => {
        const first = Array.from({ length: 200_000 }, () => 1);

        expect(diffObjects({ first, second: [] })).toHaveLength(200_000);
    });

    it("lists the changes of a shared object at every path", () => {
        const before = { n: 1 };
        const after = { n: 2 };

        expect(
            diffObjects({
                first: { a: before, b: before },
                second: { a: after, b: after },
            }).map((change) => change.path.join(".")),
        ).toEqual(["a.n", "b.n"]);
    });

    it("lists the changes of an object of a loop at one path", () => {
        const build = (n: number): Record<string, unknown> => {
            const node: Record<string, unknown> = { n };
            node["self"] = node;
            return node;
        };
        const [before, after] = [build(1), build(2)];

        expect(
            diffObjects({
                first: { a: before, b: before },
                second: { a: after, b: after },
            }),
        ).toEqual([{ path: ["a", "n"], kind: "changed", before: 1, after: 2 }]);
    });

    it("compares arrays by index and ignores their other properties", () => {
        const first = "abc".match(/b/);
        const second = "xxb".match(/b/);

        expect(diffObjects({ first, second })).toEqual([]);
    });

    it("reads an empty array slot as undefined, so the list applies", () => {
        // eslint-disable-next-line no-sparse-arrays
        const sparse = [1, , 3];
        const full = [1, 2, 3];

        expect(diffObjects({ first: full, second: sparse })).toEqual([
            { path: [1], kind: "changed", before: 2, after: undefined },
        ]);
        expect(diffObjects({ first: sparse, second: full })).toEqual([
            { path: [1], kind: "changed", before: undefined, after: 2 },
        ]);
    });

    it("gives one change for two different class instances", () => {
        class User {
            name = "Ann";
        }
        const [before, after] = [new User(), new User()];

        expect(
            diffObjects({ first: { user: before }, second: { user: after } }),
        ).toEqual([{ path: ["user"], kind: "changed", before, after }]);
    });
});
