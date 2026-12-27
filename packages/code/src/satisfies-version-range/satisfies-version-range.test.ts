import { describe, expect, it } from "vitest";
import { satisfiesVersionRange } from "./satisfies-version-range.js";

describe("satisfiesVersionRange", () => {
    it("matches every documented example", () => {
        expect(
            satisfiesVersionRange({
                version: "1.4.0",
                range: "^1.2.0 || >=3",
            }),
        ).toBe(true);
        expect(
            satisfiesVersionRange({ version: "0.3.0", range: "^0.2.3" }),
        ).toBe(false);
        expect(
            satisfiesVersionRange({ version: "2.0.0-rc.1", range: ">=1.0.0" }),
        ).toBe(false);
        expect(
            satisfiesVersionRange({
                version: "2.0.0-rc.1",
                range: ">=1.0.0",
                includePrereleases: true,
            }),
        ).toBe(true);
    });

    it("gives false for text that is not a version", () => {
        expect(satisfiesVersionRange({ version: "latest", range: "*" })).toBe(
            false,
        );
    });

    it("reads each side of || by itself", () => {
        expect(
            satisfiesVersionRange({
                version: "1.0.0-rc",
                range: "* || 1.0.0-rc",
            }),
        ).toBe(true);
    });

    it("throws for a bad range, whatever the version", () => {
        expect(() =>
            satisfiesVersionRange({ version: "latest", range: "newest" }),
        ).toThrow(
            'satisfiesVersionRange: range must be a range in npm syntax, received "newest"',
        );
    });

    it.each([
        { version: " 1.0.0", range: "*" },
        { version: "1.0.0 ", range: "*" },
        { version: "1.0.0-9007199254740993", range: "*" },
    ])("gives false for the version $version", (arguments_) => {
        expect(
            satisfiesVersionRange({
                ...arguments_,
                includePrereleases: true,
            }),
        ).toBe(false);
    });

    it.each([
        { range: ">=0.0.0", expected: false },
        { range: "0", expected: true },
        { range: "0.x", expected: true },
        { range: "~0", expected: true },
    ])(
        "gives $expected for 0.0.0-rc in $range with pre-releases",
        ({ range, expected }) => {
            expect(
                satisfiesVersionRange({
                    version: "0.0.0-rc",
                    range,
                    includePrereleases: true,
                }),
            ).toBe(expected);
        },
    );

    it.each(["v =1.2", ">=v v1", "1.2+b"])("refuses the range %s", (range) => {
        expect(() =>
            satisfiesVersionRange({ version: "1.2.0", range }),
        ).toThrow(RangeError);
    });

    it("takes a capital V in a range", () => {
        expect(
            satisfiesVersionRange({ version: "1.2.3", range: "V1.2.3" }),
        ).toBe(true);
    });
});
