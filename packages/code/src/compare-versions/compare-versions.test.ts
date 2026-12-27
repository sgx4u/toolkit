import { describe, expect, it } from "vitest";
import { compareVersions } from "./compare-versions.js";

describe("compareVersions", () => {
    it.each([
        { first: "1.9.0", second: "1.10.0", expected: -1 },
        { first: "1.0.0", second: "1.0.0-rc.1", expected: 1 },
        { first: "17", second: "17.0.0", expected: 0 },
        { first: "v1.0.0+1", second: "1.0.0+2", expected: 0 },
        { first: "17.2", second: "17.10", expected: -1 },
        { first: "120.0.6099.109", second: "120.0.6099.71", expected: 1 },
    ])("gives $expected for $first and $second", (entry) => {
        const { first, second, expected } = entry;
        expect(compareVersions({ first, second })).toBe(expected);
    });

    it("gives undefined when one side is not a version", () => {
        expect(
            compareVersions({ first: "latest", second: "1.0.0" }),
        ).toBeUndefined();
        expect(
            compareVersions({ first: "1.0.0", second: "24.04" }),
        ).toBeUndefined();
    });

    it("sorts a list", () => {
        const versions = Object.freeze(["1.0.0", "1.0.0-beta.2", "0.9.0"]);

        expect(
            [...versions].sort(
                (first, second) => compareVersions({ first, second }) ?? 0,
            ),
        ).toEqual(["0.9.0", "1.0.0-beta.2", "1.0.0"]);
    });
});
