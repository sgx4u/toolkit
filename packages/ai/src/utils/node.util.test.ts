import { describe, expect, it } from "vitest";
import { isNode, toNode, toNodes, toText } from "./node.util.js";

describe("node readers", () => {
    it("takes an object and not a list or null", () => {
        expect([{}, [], null, "a"].map(isNode)).toEqual([
            true,
            false,
            false,
            false,
        ]);
    });

    it("gives an empty value for another kind of value", () => {
        expect(toNode("a")).toEqual({});
        expect(toNode({ a: 1 })).toEqual({ a: 1 });
        expect(toNodes([{ a: 1 }, "b", null])).toEqual([{ a: 1 }]);
        expect(toNodes({ a: 1 })).toEqual([]);
        expect(toText(1)).toBe("");
        expect(toText("a")).toBe("a");
    });
});
