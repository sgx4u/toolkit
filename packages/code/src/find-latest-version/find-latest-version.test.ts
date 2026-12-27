import { describe, expect, it } from "vitest";
import { findLatestVersion } from "./find-latest-version.js";

describe("findLatestVersion", () => {
    it("matches every documented example", () => {
        expect(
            findLatestVersion({
                versions: ["v1.9.0", "v1.10.0", "v2.0.0-rc.1", "nightly"],
            }),
        ).toBe("v1.10.0");
        expect(
            findLatestVersion({
                versions: ["1.4.0", "1.5.2", "2.0.0"],
                range: "^1.0.0",
            }),
        ).toBe("1.5.2");
        expect(
            findLatestVersion({ versions: ["1.0.0"], range: ">=2" }),
        ).toBeUndefined();
    });

    it("takes a pre-release with the option or when the range names it", () => {
        const versions = Object.freeze(["1.0.0", "2.0.0-rc.1"]);

        expect(findLatestVersion({ versions, includePrereleases: true })).toBe(
            "2.0.0-rc.1",
        );
        expect(findLatestVersion({ versions, range: ">=2.0.0-rc.0" })).toBe(
            "2.0.0-rc.1",
        );
    });

    it("keeps the first of equal versions", () => {
        expect(findLatestVersion({ versions: ["1.0", "v1.0.0"] })).toBe("1.0");
    });

    it("gives undefined for an empty list", () => {
        expect(findLatestVersion({ versions: [] })).toBeUndefined();
    });

    it("throws for a bad range, also with an empty list", () => {
        expect(() =>
            findLatestVersion({ versions: [], range: "newest" }),
        ).toThrow(
            'findLatestVersion: range must be a range in npm syntax, received "newest"',
        );
    });
});
