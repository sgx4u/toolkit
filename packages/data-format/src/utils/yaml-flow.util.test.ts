import { describe, expect, it } from "vitest";
import { createCursor } from "./yaml-cursor.util.js";
import { readFlowCollection } from "./yaml-flow.util.js";

/** Reads a flow list or map at the top level. */
function read(text: string): unknown {
    return readFlowCollection(createCursor(text, false), -1, {});
}

describe("readFlowCollection", () => {
    it.each([
        ["[a, [b], {c: d},]", ["a", ["b"], { c: "d" }]],
        ['{"a":1, b: [], c, d:e}', { a: 1, b: [], c: null, "d:e": null }],
        ['[a: 1, "b":2, !!str, &x y, *x]', [{ a: 1 }, { b: 2 }, "", "y", "y"]],
        ["{a\n: 1}", { a: 1 }],
    ])("reads %j", (text, value) => {
        expect(read(text)).toEqual(value);
    });

    it.each([
        "[a,,b]",
        "[- a]",
        "[a\n: 1]",
        "[[a]: 1]",
        "{? a: 1}",
        "[a] ",
        "[&x *x]",
        '["a" b]',
    ])("reads or refuses %j without reading it wrong", (text) => {
        if (text === "[a] ") expect(read(text)).toEqual(["a"]);
        else expect(() => read(text)).toThrow();
    });
});
