import { describe, expect, it } from "vitest";
import {
    compareReadVersions,
    readNumber,
    readPrerelease,
    readVersion,
} from "./version.util.js";

describe("readVersion", () => {
    it("reads one to four parts and fills the rest with 0", () => {
        expect(readVersion("17")?.numbers).toEqual([17, 0, 0, 0]);
        expect(readVersion("v120.0.6099.109")).toEqual({
            numbers: [120, 0, 6099, 109],
            partCount: 4,
            prerelease: [],
            build: [],
        });
    });

    it.each(["", "v", "1.2.3.4.5", "1.02", "1.2.", " 1.2", "1.2.3+", "1.2.3-"])(
        "refuses %j",
        (text) => {
            expect(readVersion(text)).toBeUndefined();
        },
    );
});

describe("readPrerelease", () => {
    it("reads numbers as numbers and refuses bad identifiers", () => {
        expect(readPrerelease("rc.1.01a")).toEqual(["rc", 1, "01a"]);
        expect(readPrerelease("01")).toBeUndefined();
        expect(readPrerelease("a..b")).toBeUndefined();
        expect(readPrerelease("9007199254740992")).toBeUndefined();
    });
});

describe("readNumber", () => {
    it("reads a safe integer without a leading zero", () => {
        expect(readNumber("0")).toBe(0);
        expect(readNumber("9007199254740991")).toBe(Number.MAX_SAFE_INTEGER);
        expect(readNumber("00")).toBeUndefined();
        expect(readNumber("1e3")).toBeUndefined();
    });
});

describe("compareReadVersions", () => {
    it("orders the pre-releases of SemVer 2.0.0", () => {
        const ordered = [
            "1.0.0-alpha",
            "1.0.0-alpha.1",
            "1.0.0-alpha.beta",
            "1.0.0-beta",
            "1.0.0-beta.2",
            "1.0.0-beta.11",
            "1.0.0-rc.1",
            "1.0.0",
        ].map((text) => readVersion(text)!);

        for (const [index, lower] of ordered.entries()) {
            expect(compareReadVersions(lower, lower)).toBe(0);
            for (const higher of ordered.slice(index + 1)) {
                expect(compareReadVersions(lower, higher)).toBe(-1);
                expect(compareReadVersions(higher, lower)).toBe(1);
            }
        }
    });
});
