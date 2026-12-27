import { describe, expect, it } from "vitest";
import { getVersionDifference } from "./get-version-difference.js";

describe("getVersionDifference", () => {
    it.each([
        { first: "1.2.3", second: "2.0.0", expected: "major" },
        { first: "1.2.3", second: "1.3.0-beta.0", expected: "minor" },
        { first: "1.2.4", second: "1.2.3", expected: "patch" },
        { first: "1.2.3.1", second: "1.2.3", expected: "patch" },
        { first: "1.0.0-rc.1", second: "1.0.0", expected: "prerelease" },
        { first: "1.0.0-rc.1", second: "1.0.0-rc.2", expected: "prerelease" },
        { first: "1.0.0+1", second: "1.0.0+2", expected: undefined },
        { first: "1.2", second: "v1.2.0", expected: undefined },
        { first: "1.0.0", second: "next", expected: undefined },
        { first: "next", second: "1.0.0", expected: undefined },
    ])("gives $expected for $first and $second", (entry) => {
        const { first, second, expected } = entry;
        expect(getVersionDifference({ first, second })).toBe(expected);
    });
});
