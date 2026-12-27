import { describe, expect, it } from "vitest";
import { parseVersion } from "./parse-version.js";

describe("parseVersion", () => {
    it("matches every documented example", () => {
        expect(parseVersion("v1.2.3-beta.1+build.5")).toEqual({
            major: 1,
            minor: 2,
            patch: 3,
            prerelease: ["beta", 1],
            build: ["build", "5"],
        });
        expect(parseVersion("1.2")).toBeUndefined();
    });

    it("keeps build data as written and allows its leading zeros", () => {
        expect(parseVersion("V1.0.0+001")).toEqual({
            major: 1,
            minor: 0,
            patch: 0,
            prerelease: [],
            build: ["001"],
        });
    });

    it.each([
        "",
        "1.2.3.4",
        "01.2.3",
        "1.2.3-01",
        "=1.2.3",
        " 1.2.3",
        "1.2.3\n",
        "1.2.x",
        "9007199254740992.0.0",
    ])("gives undefined for %j", (text) => {
        expect(parseVersion(text)).toBeUndefined();
    });
});
