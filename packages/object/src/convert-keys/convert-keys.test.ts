import { describe, expect, it } from "vitest";
import { convertKeys } from "./convert-keys.js";

const upper = (key: string): string => key.toUpperCase();

describe("convertKeys", () => {
    it("converts nested keys when deep", () => {
        const object = Object.freeze({ a: { b: 1 }, list: [{ c: 2 }] });

        expect(convertKeys({ object, convert: upper, deep: true })).toEqual({
            A: { B: 1 },
            LIST: [{ C: 2 }],
        });
    });

    it("does not pass array indexes to the function", () => {
        expect(
            convertKeys({
                object: [{ a: ["b"] }],
                convert: (key) => `x${key}`,
                deep: true,
            }),
        ).toStrictEqual([{ xa: ["b"] }]);
    });

    it("converts only the top level by default", () => {
        expect(
            convertKeys({ object: { a: { b: 1 } }, convert: upper }),
        ).toEqual({ A: { b: 1 } });
    });

    it("keeps a cycle", () => {
        const object: Record<string, unknown> = {};
        object["self"] = object;
        const result = convertKeys({ object, convert: upper, deep: true });

        expect(result["SELF"]).toBe(result);
    });

    it("keeps the later value of two keys that get one name", () => {
        expect(
            convertKeys({ object: { a: 1, b: 2 }, convert: () => "x" }),
        ).toEqual({ x: 2 });
    });
});
