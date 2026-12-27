import { describe, expect, it } from "vitest";
import { isInRange, readRange } from "./range.util.js";
import { readVersion } from "./version.util.js";

function fits(version: string, range: string, include = false): boolean {
    return isInRange(
        readVersion(version)!,
        readRange(range, include, "test"),
        include,
    );
}

describe("readRange", () => {
    it.each([
        { range: "^1.2.3", inside: "1.9.0", outside: "2.0.0" },
        { range: "^0.2.3", inside: "0.2.9", outside: "0.3.0" },
        { range: "^0.0.3", inside: "0.0.3", outside: "0.0.4" },
        { range: "^0.0", inside: "0.0.9", outside: "0.1.0" },
        { range: "^0", inside: "0.9.0", outside: "1.0.0" },
        { range: "~1.2.3", inside: "1.2.9", outside: "1.3.0" },
        { range: "~>1", inside: "1.9.0", outside: "2.0.0" },
        { range: "1.2", inside: "1.2.9", outside: "1.3.0" },
        { range: "~>1.2.3", inside: "1.2.9", outside: "1.3.0" },
        { range: "=v1.x", inside: "1.0.0", outside: "2.0.0" },
        { range: "1.2.3", inside: "1.2.3+build", outside: "1.2.4" },
        { range: ">1.2", inside: "1.3.0", outside: "1.2.9" },
        { range: ">1", inside: "2.0.0", outside: "1.9.9" },
        { range: ">=1.2", inside: "1.2.0", outside: "1.1.9" },
        { range: ">=1.2", inside: "2.0.0", outside: "0.9.0" },
        { range: "<1.2", inside: "1.1.9", outside: "1.2.0" },
        { range: "<=1.2", inside: "1.2.9", outside: "1.3.0" },
        { range: "<=1.2", inside: "0.5.0", outside: "2.0.0" },
        { range: ">= 1.2.0 < 2", inside: "1.5.0", outside: "2.0.0" },
        { range: "1.2.0 - 2.3.4", inside: "2.3.4", outside: "2.3.5" },
        { range: "1.2 - 2.3", inside: "2.3.9", outside: "2.4.0" },
        { range: "* - 2", inside: "0.0.1", outside: "3.0.0" },
        { range: "2 - *", inside: "9.0.0", outside: "1.0.0" },
        { range: "^1 || ^3", inside: "3.1.0", outside: "2.0.0" },
    ])(
        "$range holds $inside and not $outside",
        ({ range, inside, outside }) => {
            expect(fits(inside, range)).toBe(true);
            expect(fits(outside, range)).toBe(false);
        },
    );

    it.each(["", "*", "x.X.*", ">=*", "~*", "^x", "1 ||"])(
        "%j fits every release",
        (range) => {
            expect(fits("0.0.0", range)).toBe(true);
            expect(fits("99.0.0", range)).toBe(true);
        },
    );

    it.each([">*", "<*"])("%j fits nothing", (range) => {
        expect(fits("1.0.0", range, true)).toBe(false);
    });

    it.each([
        "latest",
        "1.2.3.4",
        ">",
        "> > 1",
        "^=1",
        "vv1.2.3",
        "1.x.3",
        "1.2.x-rc",
        "1.2.3*",
        "1 - 2 - 3",
        "1 - ",
        "a - 2",
        "1 - a",
        ">=1 - 2",
        "1 | 2",
        "1.02.0",
    ])("throws for %j", (range) => {
        expect(() => fits("1.0.0", range)).toThrow(
            new RangeError(
                `test: range must be a range in npm syntax, received ${JSON.stringify(range)}`,
            ),
        );
    });

    it("lets a pre-release in only for the version the range names", () => {
        expect(fits("1.2.3-rc.2", "^1.2.3-rc.1")).toBe(true);
        expect(fits("1.2.4-rc.2", "^1.2.3-rc.1")).toBe(false);
        expect(fits("1.2.4-rc.2", "^1.2.3-rc.1", true)).toBe(true);
        expect(fits("2.0.0-rc.1", "^1.2.3", true)).toBe(false);
    });

    it("lowers partial bounds to their first pre-release with the option", () => {
        expect(fits("1.2.0-rc", "1.2.x", true)).toBe(true);
        expect(fits("1.2.0-rc", "~1.2", true)).toBe(true);
        expect(fits("1.3.0-rc", ">1.2", true)).toBe(true);
        expect(fits("1.3.0-rc", ">1.2")).toBe(false);
        expect(fits("1.2.9-rc", ">1.2", true)).toBe(false);
        expect(fits("1.0.0-rc", "1.0.0 - 2", true)).toBe(true);
        expect(fits("1.0.0-alpha", "1.0.0-beta - 2", true)).toBe(false);
        expect(fits("1.0.0-rc", "1.0.0-beta - 2", true)).toBe(true);
        expect(fits("2.0.1-0", "1.0.0 - 2.0.0", true)).toBe(false);
    });

    it("counts a fourth part of the version", () => {
        expect(fits("1.2.3.1", ">1.2.3")).toBe(true);
        expect(fits("1.2.3.1", "1.2.3")).toBe(false);
        expect(fits("1.2.3.1", "1.2")).toBe(true);
    });
});
