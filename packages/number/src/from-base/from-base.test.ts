import { describe, expect, it } from "vitest";
import { fromBase } from "./from-base.js";

describe("fromBase", () => {
    it.each([
        ["0xff", 16, 255],
        ["FF", 16, 255],
        ["-1010", 2, -10],
        ["0b1010", 2, 10],
        ["0o17", 8, 15],
        ["0b1", 16, 177],
        ["zz", 36, 1295],
        ["0", 10, 0],
    ])("reads %s in base %s", (text, base, value) => {
        expect(fromBase({ text, base })).toBe(value);
    });

    it.each([
        ["12abc", 10],
        ["", 10],
        ["0x", 16],
        ["\u212A", 36],
        [" 1", 10],
        ["0b10", 10],
        ["1", 1],
        ["0", 1],
        ["1", 37],
        ["1", 2.5],
        ["f".repeat(20), 16],
    ])("refuses %j in base %s", (text, base) => {
        expect(fromBase({ text, base })).toBeUndefined();
    });
});
