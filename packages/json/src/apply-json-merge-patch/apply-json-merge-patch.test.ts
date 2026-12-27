import { describe, expect, it } from "vitest";
import { applyJsonMergePatch } from "./apply-json-merge-patch.js";

describe("applyJsonMergePatch", () => {
    it.each([
        [
            { a: 1, b: 2 },
            { a: null, c: 3 },
            { b: 2, c: 3 },
        ],
        [{ a: { b: 1, c: 2 } }, { a: { b: null } }, { a: { c: 2 } }],
        [{ a: [1] }, { a: [2] }, { a: [2] }],
        ["x", { a: { b: null } }, { a: {} }],
        [{ a: 1 }, [1], [1]],
        [{ a: 1 }, null, null],
        [{}, { constructor: { a: 1 } }, { constructor: { a: 1 } }],
    ])("merges %j with %j", (document, patch, expected) => {
        expect(applyJsonMergePatch({ document, patch })).toEqual(expected);
    });

    it("ignores __proto__ and leaves the input alone", () => {
        const document = Object.freeze({ a: 1 });
        const patch = JSON.parse('{"__proto__": {"p": 1}, "b": 2}') as object;
        const result = applyJsonMergePatch({ document, patch });

        expect(result).toEqual({ a: 1, b: 2 });
        expect(Object.getPrototypeOf(result)).toBe(Object.prototype);
    });

    it("replaces instead of merging below 500 levels", () => {
        const nest = (value: unknown, levels: number) => {
            let result = value;
            for (let level = 0; level < levels; level += 1) {
                result = { a: result };
            }
            return result;
        };
        const merge = (levels: number) =>
            JSON.stringify(
                applyJsonMergePatch({
                    document: nest({ b: 1 }, levels),
                    patch: nest({ c: 2 }, levels),
                }),
            );

        expect(merge(499)).toBe(JSON.stringify(nest({ b: 1, c: 2 }, 499)));
        expect(merge(500)).toBe(JSON.stringify(nest({ c: 2 }, 500)));
    });

    it("ends on a value that holds itself more than once", () => {
        const make = (n: number) => {
            const root: Record<string, unknown> = { n };
            root["a"] = { up: root, n };
            root["b"] = { up: root, n };
            return root;
        };
        const patch = make(1);

        expect(applyJsonMergePatch({ document: {}, patch })).toBe(patch);
    }, 2000);
});

it("treats an undefined property of a patch as missing", () => {
    expect(
        applyJsonMergePatch({
            document: { name: "Ada", age: 3 },
            patch: { name: undefined, age: 4, city: undefined },
        }),
    ).toStrictEqual({ name: "Ada", age: 4 });
});
