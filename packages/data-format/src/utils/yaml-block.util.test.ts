import { describe, expect, it } from "vitest";
import { readYaml } from "./yaml-reader.util.js";

/** Reads one document. */
function read(text: string): unknown {
    const reading = readYaml({ text, isSingle: true, hasMergeKeys: false });
    return reading.success ? reading.value[0] : reading.reason;
}

describe("the block reader", () => {
    it.each([
        [
            "a:\n- b\n- c: 1\n  d: 2\n- - e\ne: f",
            { a: ["b", { c: 1, d: 2 }, ["e"]], e: "f" },
        ],
        [
            "- &a\n  b: 1\n- &c d: 2\n- !!map\n  &e f: 3",
            [{ b: 1 }, { d: 2 }, { f: 3 }],
        ],
        [
            "a: &x\n- 1\nb: *x\nc:\nd: !!str\n",
            { a: [1], b: [1], c: null, d: "" },
        ],
        ["key:\n \tvalue", { key: "value" }],
    ])("reads %j", (text, value) => {
        expect(read(text)).toEqual(value);
    });

    it.each([
        "&a - b",
        "&a\n&b c",
        "&a x: *y",
        "a: &b *c",
        "-\ta: 1",
        "a: 1\n- b",
        "a: 1\nb",
        "- a\nb: 1",
        "a: |x",
        'a: "b\n c": 1',
        "--- a: 1",
    ])("refuses %j", (text) => {
        expect(typeof read(text)).toBe("string");
    });
});
