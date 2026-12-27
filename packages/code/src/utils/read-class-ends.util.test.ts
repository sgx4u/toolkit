import { describe, expect, it } from "vitest";
import {
    readClassEnds,
    readGroupEnd,
    readGroupEnds,
    splitOptions,
} from "./read-class-ends.util.js";

describe("readClassEnds", () => {
    it("gives the index after each closing bracket", () => {
        expect(readClassEnds("[a]")[0]).toBe(3);
        expect(readClassEnds("[]]")[0]).toBe(3);
        expect(readClassEnds("[[:digit:]]")[0]).toBe(11);
        expect(readClassEnds("[\\]]")[0]).toBe(4);
        expect(readClassEnds("[a")[0]).toBe(-1);
    });
});

describe("extended groups", () => {
    const pattern = "@(a|{b|c}|[|])x(/)";
    const classEnds = readClassEnds(pattern);
    const groupEnds = readGroupEnds(pattern, classEnds);

    it("finds the end of a marked group without a slash", () => {
        expect(readGroupEnd(pattern, groupEnds, 0)).toBe(13);
        expect(readGroupEnd(pattern, groupEnds, 14)).toBe(-1);
    });

    it.each([
        [true, ["a", "{b|c}", "[|]"]],
        [false, ["a", "{b", "c}", "[|]"]],
    ])("splits options, brace aware %s", (isBraceAware, expected) => {
        const options = splitOptions(
            pattern,
            { classEnds, groupEnds },
            { start: 2, end: 13, isBraceAware },
        );
        expect(options.map(([from, to]) => pattern.slice(from, to))).toEqual(
            expected,
        );
    });
});
