import { describe, expect, it } from "vitest";
import { toJsonValue } from "../to-json-value/to-json-value.js";
import { createJsonMergePatch } from "./create-json-merge-patch.js";

describe("createJsonMergePatch", () => {
    it.each([
        [{ a: 1, b: 2 }, { b: 3 }, { a: null, b: 3 }],
        [{ a: { b: 1, c: 2 } }, { a: { b: 1, c: 3 } }, { a: { c: 3 } }],
        [{ a: 1 }, { a: 1 }, {}],
        [{ a: [1] }, { a: [1, 2], d: { e: 1 } }, { a: [1, 2], d: { e: 1 } }],
        [1, { a: 1 }, { a: 1 }],
        [{ a: 1 }, [1], [1]],
        [{}, { constructor: { a: 1 } }, { constructor: { a: 1 } }],
    ])("turns %j into %j", (before, after, expected) => {
        expect(createJsonMergePatch({ before, after })).toEqual(expected);
    });

    it("ends on a value that holds itself more than once", () => {
        const make = (n: number) => {
            const root: Record<string, unknown> = { n };
            root["a"] = { up: root, n };
            root["b"] = { up: root, n };
            return root;
        };
        const after = make(2);

        expect(createJsonMergePatch({ before: make(1), after })).toBe(after);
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
    expect(createJsonMergePatch({ before, after })).toEqual(after);
});

it("takes a change that is nested deeper than 500 levels whole", () => {
    const nest = (value: Record<string, unknown>, levels: number) => {
        let result = value;
        for (let level = 0; level < levels; level += 1) result = { a: result };
        return result;
    };
    const diff = (levels: number) =>
        JSON.stringify(
            createJsonMergePatch({
                before: nest({ b: 1, c: 1 }, levels),
                after: nest({ b: 1, c: 2 }, levels),
            }),
        );

    expect(diff(499)).toBe(JSON.stringify(nest({ c: 2 }, 499)));
    expect(diff(500)).toBe(JSON.stringify(nest({ b: 1, c: 2 }, 500)));
});
