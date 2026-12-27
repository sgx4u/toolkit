import { describe, expect, it } from "vitest";
import { getJsonPointerValue } from "./get-json-pointer-value.js";

describe("getJsonPointerValue", () => {
    const document = Object.freeze({ a: [5, 6], b: null, c: "text" });

    it.each([
        ["/a/1", 6],
        ["/b", null],
        ["", document],
        ["/a/2", undefined],
        ["/a/01", undefined],
        ["/a/length", undefined],
        ["/b/c", undefined],
        ["/c/0", undefined],
        ["/__proto__", undefined],
        ["/toString", undefined],
        ["x", undefined],
    ])("reads %j", (pointer, expected) => {
        expect(getJsonPointerValue({ document, pointer })).toBe(expected);
    });
});
